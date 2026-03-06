from datetime import datetime, timezone
from decimal import Decimal, InvalidOperation
from typing import Any, Dict, List, Optional
import re
import xml.etree.ElementTree as ET

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import PlainTextResponse
from fastapi.middleware.cors import CORSMiddleware


XBRLI_NS = "http://www.xbrl.org/2003/instance"
LINK_NS = "http://www.xbrl.org/2003/linkbase"
XLINK_NS = "http://www.w3.org/1999/xlink"

ET.register_namespace("xbrli", XBRLI_NS)
ET.register_namespace("link", LINK_NS)
ET.register_namespace("xlink", XLINK_NS)

app = FastAPI(title="Generic JSON to XBRL API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],   # for development only
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def sanitize_concept_name(name: str) -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9_-]", "_", str(name or "").strip())
    cleaned = re.sub(r"^[^a-zA-Z_]+", "", cleaned)
    return cleaned or "UnknownConcept"


def is_plain_object(value: Any) -> bool:
    return isinstance(value, dict)


def parse_datetime(value: str) -> datetime:
    value = value.strip()
    if value.endswith("Z"):
        value = value[:-1] + "+00:00"
    return datetime.fromisoformat(value)


def is_date_like(value: Any) -> bool:
    if not isinstance(value, str):
        return False
    try:
        parse_datetime(value)
        return True
    except Exception:
        return False


def format_date_only(value: Optional[str]) -> str:
    if not value:
        return ""
    try:
        return parse_datetime(value).date().isoformat()
    except Exception:
        return ""


def format_datetime_iso(value: str) -> str:
    try:
        return parse_datetime(value).isoformat()
    except Exception:
        return str(value)


def is_numeric_value(value: Any) -> bool:
    if isinstance(value, bool):
        return False
    if isinstance(value, (int, float)):
        return True
    if isinstance(value, str):
        try:
            Decimal(value.strip())
            return True
        except (InvalidOperation, ValueError):
            return False
    return False


def flatten_object(obj: Dict[str, Any], parent_key: str = "") -> List[Dict[str, Any]]:
    result: List[Dict[str, Any]] = []

    for key, value in (obj or {}).items():
        full_key = f"{parent_key}_{key}" if parent_key else str(key)

        if value is None or value == "":
            continue

        if isinstance(value, list):
            if not value:
                continue

            for idx, item in enumerate(value, start=1):
                array_key = f"{full_key}_{idx}"

                if item is None or item == "":
                    continue

                if is_plain_object(item):
                    result.extend(flatten_object(item, array_key))
                elif isinstance(item, list):
                    for inner_idx, inner_item in enumerate(item, start=1):
                        nested_key = f"{array_key}_{inner_idx}"
                        if inner_item is None or inner_item == "":
                            continue
                        if is_plain_object(inner_item):
                            result.extend(flatten_object(inner_item, nested_key))
                        else:
                            result.append({"key": nested_key, "value": inner_item})
                else:
                    result.append({"key": array_key, "value": item})
            continue

        if is_plain_object(value):
            result.extend(flatten_object(value, full_key))
            continue

        result.append({"key": full_key, "value": value})

    return result


def detect_entity(obj: Dict[str, Any]) -> Dict[str, str]:
    entity_obj = obj.get("entity") if is_plain_object(obj.get("entity")) else {}

    candidates = [
        entity_obj.get("id"),
        obj.get("entityId"),
        obj.get("companyId"),
        obj.get("locationId"),
        obj.get("siteId"),
        obj.get("userProfileId"),
        obj.get("id"),
        obj.get("uniqueId"),
    ]

    identifier_value = next(
        (v for v in candidates if v is not None and v != ""),
        "UNKNOWN_ENTITY",
    )

    return {
        "scheme": str(entity_obj.get("idScheme") or "http://example.com/entity/identifier"),
        "value": str(identifier_value),
    }


def detect_period(obj: Dict[str, Any]) -> Dict[str, str]:
    period_obj = obj.get("period") if is_plain_object(obj.get("period")) else {}

    if period_obj.get("type") == "instant" and period_obj.get("instant"):
        return {
            "type": "instant",
            "instant": format_date_only(period_obj.get("instant")),
        }

    start = (
        period_obj.get("start")
        or obj.get("startDate")
        or obj.get("start_date")
        or obj.get("fromDate")
        or obj.get("from_date")
    )
    end = (
        period_obj.get("end")
        or obj.get("endDate")
        or obj.get("end_date")
        or obj.get("toDate")
        or obj.get("to_date")
    )

    if start or end:
        return {
            "type": "duration",
            "start": format_date_only(start),
            "end": format_date_only(end),
        }

    instant = (
        obj.get("date")
        or obj.get("reportedDate")
        or obj.get("created_on")
        or obj.get("createdAt")
    )

    if instant:
        return {
            "type": "instant",
            "instant": format_date_only(instant),
        }

    return {
        "type": "instant",
        "instant": datetime.now(timezone.utc).date().isoformat(),
    }


def detect_unit(obj: Dict[str, Any], facts: List[Dict[str, Any]]) -> Optional[Dict[str, str]]:
    unit_obj = obj.get("unit") if is_plain_object(obj.get("unit")) else {}

    explicit_unit = (
        unit_obj.get("measure")
        or obj.get("conversionUnit")
        or obj.get("uom")
    )

    if explicit_unit:
        normalized = str(explicit_unit).strip()
        unit_id = "U-" + re.sub(r"[^A-Z0-9]", "_", normalized.upper())
        return {
            "id": str(unit_obj.get("id") or unit_id),
            "measure": normalized if ":" in normalized else f"custom:{normalized}",
        }

    has_numeric = any(is_numeric_value(f["value"]) for f in facts)
    if has_numeric:
        return {
            "id": "U-PURE",
            "measure": "xbrli:pure",
        }

    return None


def build_xbrl(obj: Dict[str, Any]) -> str:
    taxonomy = obj.get("taxonomy") if is_plain_object(obj.get("taxonomy")) else {}
    prefix = str(taxonomy.get("prefix") or "custom")
    namespace = str(taxonomy.get("namespace") or "http://example.com/taxonomy")
    schema_ref = str(taxonomy.get("schemaRef") or "taxonomy.xsd")

    ET.register_namespace(prefix, namespace)

    entity = detect_entity(obj)
    period = detect_period(obj)

    if is_plain_object(obj.get("facts")):
        facts_source = flatten_object(obj["facts"])
    else:
        excluded = {"taxonomy", "entity", "period", "unit"}
        facts_source = flatten_object({k: v for k, v in obj.items() if k not in excluded})

    facts = [
        fact for fact in facts_source
        if fact["value"] is not None and fact["value"] != ""
    ]

    unit = detect_unit(obj, facts)
    context_id = "C1"

    root = ET.Element(f"{{{XBRLI_NS}}}xbrl")
    root.set(f"xmlns:{prefix}", namespace)

    schema = ET.SubElement(root, f"{{{LINK_NS}}}schemaRef")
    schema.set(f"{{{XLINK_NS}}}type", "simple")
    schema.set(f"{{{XLINK_NS}}}href", schema_ref)

    context = ET.SubElement(root, f"{{{XBRLI_NS}}}context", {"id": context_id})

    entity_el = ET.SubElement(context, f"{{{XBRLI_NS}}}entity")
    identifier = ET.SubElement(
        entity_el,
        f"{{{XBRLI_NS}}}identifier",
        {"scheme": entity["scheme"]},
    )
    identifier.text = entity["value"]

    period_el = ET.SubElement(context, f"{{{XBRLI_NS}}}period")
    if period["type"] == "duration":
        start_el = ET.SubElement(period_el, f"{{{XBRLI_NS}}}startDate")
        start_el.text = period.get("start", "")
        end_el = ET.SubElement(period_el, f"{{{XBRLI_NS}}}endDate")
        end_el.text = period.get("end", "")
    else:
        instant_el = ET.SubElement(period_el, f"{{{XBRLI_NS}}}instant")
        instant_el.text = period.get("instant", "")

    if unit:
        unit_el = ET.SubElement(root, f"{{{XBRLI_NS}}}unit", {"id": unit["id"]})
        measure = ET.SubElement(unit_el, f"{{{XBRLI_NS}}}measure")
        measure.text = unit["measure"]

    for fact in facts:
        concept = sanitize_concept_name(fact["key"])
        value = fact["value"]

        fact_el = ET.SubElement(root, f"{{{namespace}}}{concept}")
        fact_el.set("contextRef", context_id)

        if is_numeric_value(value) and unit:
            fact_el.set("unitRef", unit["id"])
            fact_el.set("decimals", "6")
            fact_el.text = f"{Decimal(str(value)):.6f}"
        elif isinstance(value, bool):
            fact_el.text = "true" if value else "false"
        elif is_date_like(value):
            fact_el.text = format_datetime_iso(str(value))
        else:
            fact_el.text = str(value)

    xml_bytes = ET.tostring(root, encoding="utf-8", xml_declaration=True)
    return xml_bytes.decode("utf-8")


@app.get("/")
def health() -> Dict[str, str]:
    return {"status": "ok", "message": "POST JSON to /convert and get XBRL back"}


@app.post("/convert", response_class=PlainTextResponse)
async def convert(request: Request) -> PlainTextResponse:
    try:
        payload = await request.json()
    except Exception:
        raise HTTPException(status_code=400, detail="Request body must be valid JSON.")

    if not isinstance(payload, dict):
        raise HTTPException(status_code=400, detail="Top-level JSON must be an object.")

    try:
        xbrl = build_xbrl(payload)
        return PlainTextResponse(content=xbrl, media_type="application/xml")
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Conversion failed: {exc}")