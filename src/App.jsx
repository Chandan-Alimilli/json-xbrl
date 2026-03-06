import React, { useState } from "react";
import img from "./assets/json-xbrl.png";

function App() {
  const [jsonInput, setJsonInput] = useState("");
  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");



  const RIGHT_TOP_LOGO =
    "https://eisqr.com/wp-content/uploads/2023/05/eisqr-logo.png-1.webp";
  const RIGHT_MAIN_IMAGE =
    "https://eisqr.com/wp-content/uploads/2023/05/eisqr-logo.png-1.webp";

  const handleConvert = async () => {
    setError("");
    setOutput("");

    if (!jsonInput.trim()) {
      setError("Please paste JSON input.");
      return;
    }

    let parsed;
    try {
      parsed = JSON.parse(jsonInput);
    } catch {
      setError("Invalid JSON format.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("http://127.0.0.1:8000/convert", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(parsed),
      });

      if (!response.ok) {
        const text = await response.text();
        throw new Error(text || "Conversion failed.");
      }

      const contentType = response.headers.get("content-type") || "";

      if (contentType.includes("application/json")) {
        const data = await response.json();
        setOutput(
          data.xbrl || data.output || data.result || JSON.stringify(data, null, 2)
        );
      } else {
        const text = await response.text();
        setOutput(text);
      }
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setJsonInput("");
    setOutput("");
    setError("");
  };

  return (
    <div style={styles.page}>
      <div style={styles.leftPane}>
        <div style={styles.leftGlowOne} />
        <div style={styles.leftGlowTwo} />

        <div style={styles.leftContent}>
          <div style={styles.hero}>
            <div style={styles.badge}>POC By Chandan</div>
            <h1 style={styles.title}>POC of JSON to XBRL Conversion</h1>
            <p style={styles.subtitle}>
              {/* Clean frontend UI connected to backend conversion API. */}
            </p>
          </div>

          <div style={styles.cardsGrid}>
            <div style={styles.card}>
              <h2 style={styles.cardTitle}>Input JSON</h2>

              <textarea
                style={styles.textarea}
                placeholder="Paste your JSON here..."
                value={jsonInput}
                onChange={(e) => setJsonInput(e.target.value)}
              />

              <div style={styles.buttonRow}>
                <button
                  onClick={handleConvert}
                  disabled={loading}
                  style={{
                    ...styles.primaryButton,
                    ...(loading ? styles.buttonDisabled : {}),
                  }}
                >
                  {loading ? "Converting..." : "Convert"}
                </button>

                <button onClick={handleClear} style={styles.secondaryButton}>
                  Clear
                </button>
              </div>

              {error ? <div style={styles.errorBox}>{error}</div> : null}
            </div>

            <div style={styles.card}>
              <h2 style={styles.cardTitle}>Output XBRL</h2>

              <pre style={styles.outputBox}>
                {output || "Converted XBRL/XML response will appear here..."}
              </pre>
            </div>
          </div>
        </div>
      </div>

      <div style={styles.rightPane}>
        <div style={styles.rightTopBar}>
          <img src={RIGHT_TOP_LOGO} alt="EiSqr Logo" style={styles.topRightLogo} />
        </div>

        <div style={styles.rightImageWrap}>
          <img
            src={img}
            alt="EiSqr Visual"
            style={styles.rightMainImage}
          />
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    width: "100%",
    display: "flex",
    background: "#08111f",
    fontFamily: "Inter, Arial, sans-serif",
    overflow: "hidden",
  },

  leftPane: {
    position: "relative",
    flex: 1.55,
    minHeight: "100vh",
    background:
      "linear-gradient(135deg, #11224d 0%, #07142d 45%, #031125 100%)",
    overflow: "hidden",
  },

  leftGlowOne: {
    position: "absolute",
    top: "-120px",
    left: "-120px",
    width: "340px",
    height: "340px",
    borderRadius: "50%",
    background: "rgba(99, 102, 241, 0.18)",
    filter: "blur(90px)",
    pointerEvents: "none",
  },

  leftGlowTwo: {
    position: "absolute",
    bottom: "-140px",
    left: "10%",
    width: "340px",
    height: "340px",
    borderRadius: "50%",
    background: "rgba(59, 130, 246, 0.14)",
    filter: "blur(100px)",
    pointerEvents: "none",
  },

  leftContent: {
    position: "relative",
    zIndex: 1,
    padding: "42px 34px 28px",
    height: "100%",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    boxSizing: "border-box",
  },

  hero: {
    textAlign: "center",
    marginBottom: "34px",
  },

  badge: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "10px 18px",
    borderRadius: "999px",
    border: "1px solid rgba(129, 140, 248, 0.45)",
    background: "rgba(79, 70, 229, 0.14)",
    color: "#dbe4ff",
    fontSize: "12px",
    fontWeight: 700,
    letterSpacing: "1.5px",
    marginBottom: "18px",
  },

  title: {
    margin: 0,
    color: "#ffffff",
    fontSize: "clamp(42px, 5vw, 74px)",
    fontWeight: 800,
    lineHeight: 1.05,
  },

  subtitle: {
    marginTop: "16px",
    marginBottom: 0,
    color: "#d9e2f3",
    fontSize: "clamp(16px, 1.2vw, 22px)",
    lineHeight: 1.5,
  },

  cardsGrid: {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "26px",
    minHeight: "420px",
  },

  card: {
    background: "rgba(255,255,255,0.08)",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: "28px",
    padding: "26px",
    display: "flex",
    flexDirection: "column",
    boxShadow: "0 10px 40px rgba(0,0,0,0.18)",
    minHeight: "470px",
  },

  cardTitle: {
    margin: "0 0 18px 0",
    color: "#ffffff",
    fontSize: "22px",
    fontWeight: 700,
  },

  textarea: {
    width: "100%",
    flex: 1,
    minHeight: "340px",
    background: "#020617",
    color: "#e2e8f0",
    border: "1px solid #334155",
    borderRadius: "18px",
    padding: "18px",
    fontSize: "14px",
    lineHeight: 1.6,
    resize: "none",
    outline: "none",
    boxSizing: "border-box",
  },

  buttonRow: {
    display: "flex",
    gap: "12px",
    marginTop: "16px",
    flexWrap: "wrap",
  },

  primaryButton: {
    background: "linear-gradient(135deg, #4f46e5, #7c3aed)",
    color: "#fff",
    border: "none",
    borderRadius: "12px",
    padding: "12px 22px",
    fontWeight: 700,
    fontSize: "14px",
    cursor: "pointer",
  },

  secondaryButton: {
    background: "transparent",
    color: "#e2e8f0",
    border: "1px solid rgba(255,255,255,0.18)",
    borderRadius: "12px",
    padding: "12px 22px",
    fontWeight: 600,
    fontSize: "14px",
    cursor: "pointer",
  },

  buttonDisabled: {
    opacity: 0.7,
    cursor: "not-allowed",
  },

  outputBox: {
    flex: 1,
    minHeight: "340px",
    margin: 0,
    background: "#020617",
    color: "#e2e8f0",
    border: "1px solid #334155",
    borderRadius: "18px",
    padding: "18px",
    fontSize: "14px",
    lineHeight: 1.7,
    whiteSpace: "pre-wrap",
    wordBreak: "break-word",
    overflow: "auto",
    boxSizing: "border-box",
  },

  errorBox: {
    marginTop: "14px",
    padding: "12px 14px",
    borderRadius: "12px",
    background: "rgba(239,68,68,0.14)",
    border: "1px solid rgba(239,68,68,0.28)",
    color: "#fecaca",
    fontSize: "14px",
  },

  rightPane: {
    width: "32%",
    minWidth: "360px",
    minHeight: "100vh",
    background: "#111827",
    position: "relative",
    display: "flex",
    flexDirection: "column",
    justifyContent: "flex-start",
    padding: "24px 24px 32px",
    boxSizing: "border-box",
  },

  rightTopBar: {
    width: "100%",
    display: "flex",
    justifyContent: "flex-end",
    alignItems: "center",
    marginBottom: "26px",
  },

  topRightLogo: {
    width: "90px",
    height: "90px",
    objectFit: "contain",
    borderRadius: "16px",
    background: "#ffffff",
    padding: "8px",
    boxSizing: "border-box",
  },

  rightImageWrap: {
    flex: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },

  rightMainImage: {
    width: "100%",
    maxWidth: "420px",
    maxHeight: "78vh",
    objectFit: "contain",
    borderRadius: "28px",
    background: "#050525",
    padding: "18px",
    boxSizing: "border-box",
    background: "#111827",
    boxShadow: "0 12px 40px ",
  },
};

export default App;