import React, { useEffect, useMemo, useState } from "react";
import img from "./assets/json-xbrl.png";

function App() {
  const [jsonInput, setJsonInput] = useState("");
  const [output, setOutput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [screenWidth, setScreenWidth] = useState(window.innerWidth);

  const RIGHT_TOP_LOGO =
    "https://eisqr.com/wp-content/uploads/2023/05/eisqr-logo.png-1.webp";

  useEffect(() => {
    const handleResize = () => setScreenWidth(window.innerWidth);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const isTablet = screenWidth <= 1100;
  const isMobile = screenWidth <= 768;

  const dynamicStyles = useMemo(() => {
    return {
      page: {
        ...styles.page,
        flexDirection: isTablet ? "column" : "row",
        overflow: "auto",
      },
      leftPane: {
        ...styles.leftPane,
        flex: isTablet ? "unset" : 1.55,
        width: isTablet ? "100%" : "auto",
        minHeight: isTablet ? "auto" : "100vh",
      },
      leftContent: {
        ...styles.leftContent,
        padding: isMobile ? "24px 16px 20px" : isTablet ? "32px 22px 24px" : "42px 34px 28px",
        justifyContent: "flex-start",
      },
      hero: {
        ...styles.hero,
        marginBottom: isMobile ? "22px" : "34px",
      },
      title: {
        ...styles.title,
        fontSize: isMobile
          ? "36px"
          : isTablet
          ? "48px"
          : "clamp(42px, 5vw, 74px)",
        lineHeight: isMobile ? 1.12 : 1.05,
      },
      subtitle: {
        ...styles.subtitle,
        fontSize: isMobile ? "15px" : isTablet ? "17px" : "clamp(16px, 1.2vw, 22px)",
      },
      cardsGrid: {
        ...styles.cardsGrid,
        gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr",
        gap: isMobile ? "18px" : "26px",
      },
      card: {
        ...styles.card,
        minHeight: isMobile ? "unset" : "470px",
        padding: isMobile ? "18px" : "26px",
        borderRadius: isMobile ? "20px" : "28px",
      },
      cardTitle: {
        ...styles.cardTitle,
        fontSize: isMobile ? "18px" : "22px",
        margin: isMobile ? "0 0 14px 0" : "0 0 18px 0",
      },
      textarea: {
        ...styles.textarea,
        minHeight: isMobile ? "260px" : "340px",
        maxHeight: isMobile ? "260px" : "380px",
        padding: isMobile ? "14px" : "18px",
        fontSize: isMobile ? "13px" : "14px",
        borderRadius: isMobile ? "14px" : "18px",
      },
      outputBox: {
        ...styles.outputBox,
        minHeight: isMobile ? "260px" : "340px",
        maxHeight: isMobile ? "260px" : "380px",
        padding: isMobile ? "14px" : "18px",
        fontSize: isMobile ? "13px" : "14px",
        borderRadius: isMobile ? "14px" : "18px",
      },
      buttonRow: {
        ...styles.buttonRow,
        flexDirection: isMobile ? "column" : "row",
      },
      primaryButton: {
        ...styles.primaryButton,
        width: isMobile ? "100%" : "auto",
      },
      secondaryButton: {
        ...styles.secondaryButton,
        width: isMobile ? "100%" : "auto",
      },
      errorBox: {
        ...styles.errorBox,
        fontSize: isMobile ? "13px" : "14px",
      },
      rightPane: {
        ...styles.rightPane,
        width: isTablet ? "100%" : "32%",
        minWidth: isTablet ? "unset" : "360px",
        minHeight: isTablet ? "auto" : "100vh",
        padding: isMobile ? "16px" : "24px 24px 32px",
      },
      rightTopBar: {
        ...styles.rightTopBar,
        justifyContent: isTablet ? "center" : "flex-end",
        marginBottom: isMobile ? "14px" : "26px",
      },
      topRightLogo: {
        ...styles.topRightLogo,
        width: isMobile ? "70px" : "90px",
        height: isMobile ? "70px" : "90px",
      },
      rightImageWrap: {
        ...styles.rightImageWrap,
        minHeight: isMobile ? "220px" : isTablet ? "320px" : "unset",
      },
      rightMainImage: {
        ...styles.rightMainImage,
        maxWidth: isMobile ? "280px" : isTablet ? "420px" : "420px",
        width: isTablet ? "100%" : "100%",
        maxHeight: isMobile ? "260px" : isTablet ? "360px" : "78vh",
        padding: isMobile ? "10px" : "18px",
        borderRadius: isMobile ? "18px" : "28px",
      },
    };
  }, [isMobile, isTablet]);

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
      const response = await fetch("https://jsonxbrlbackendchandan.fly.dev/convert", {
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
    <div style={dynamicStyles.page}>
      <div style={dynamicStyles.leftPane}>
        <div style={styles.leftGlowOne} />
        <div style={styles.leftGlowTwo} />

        <div style={dynamicStyles.leftContent}>
          <div style={dynamicStyles.hero}>
            <div style={styles.badge}>POC By Chandan</div>
            <h1 style={dynamicStyles.title}>POC of JSON to XBRL Conversion</h1>
            <p style={dynamicStyles.subtitle}>
              Convert structured JSON into XBRL using a clean responsive frontend.
            </p>
          </div>

          <div style={dynamicStyles.cardsGrid}>
            <div style={dynamicStyles.card}>
              <h2 style={dynamicStyles.cardTitle}>Input JSON</h2>

              <textarea
                style={dynamicStyles.textarea}
                placeholder="Paste your JSON here..."
                value={jsonInput}
                onChange={(e) => setJsonInput(e.target.value)}
              />

              <div style={dynamicStyles.buttonRow}>
                <button
                  onClick={handleConvert}
                  disabled={loading}
                  style={{
                    ...dynamicStyles.primaryButton,
                    ...(loading ? styles.buttonDisabled : {}),
                  }}
                >
                  {loading ? "Converting..." : "Convert"}
                </button>

                <button onClick={handleClear} style={dynamicStyles.secondaryButton}>
                  Clear
                </button>
              </div>

              {error ? <div style={dynamicStyles.errorBox}>{error}</div> : null}
            </div>

            <div style={dynamicStyles.card}>
              <h2 style={dynamicStyles.cardTitle}>Output XBRL</h2>

              <pre style={dynamicStyles.outputBox}>
                {output || "Converted XBRL/XML response will appear here..."}
              </pre>
            </div>
          </div>
        </div>
      </div>

      <div style={dynamicStyles.rightPane}>
        <div style={dynamicStyles.rightTopBar}>
          <img src={RIGHT_TOP_LOGO} alt="EiSqr Logo" style={dynamicStyles.topRightLogo} />
        </div>

        <div style={dynamicStyles.rightImageWrap}>
          <img src={img} alt="JSON to XBRL" style={dynamicStyles.rightMainImage} />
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
  },

  leftPane: {
    position: "relative",
    background: "linear-gradient(135deg, #11224d 0%, #07142d 45%, #031125 100%)",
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
    height: "100%",
    display: "flex",
    flexDirection: "column",
    boxSizing: "border-box",
  },

  hero: {
    textAlign: "center",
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
    fontWeight: 800,
  },

  subtitle: {
    marginTop: "16px",
    marginBottom: 0,
    color: "#d9e2f3",
    lineHeight: 1.5,
  },

  cardsGrid: {
    display: "grid",
    minHeight: "420px",
  },

  card: {
    background: "rgba(255,255,255,0.08)",
    border: "1px solid rgba(255,255,255,0.12)",
    display: "flex",
    flexDirection: "column",
    boxShadow: "0 10px 40px rgba(0,0,0,0.18)",
    backdropFilter: "blur(12px)",
  },

  cardTitle: {
    color: "#ffffff",
    fontWeight: 700,
  },

  textarea: {
    width: "100%",
    background: "#020617",
    color: "#e2e8f0",
    border: "1px solid #334155",
    lineHeight: 1.6,
    resize: "none",
    outline: "none",
    boxSizing: "border-box",
    overflow: "auto",
  },

  buttonRow: {
    display: "flex",
    gap: "12px",
    marginTop: "16px",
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
    boxShadow: "0 10px 20px rgba(79, 70, 229, 0.28)",
  },

  secondaryButton: {
    background: "rgba(255,255,255,0.06)",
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
    width: "100%",
    background: "#020617",
    color: "#e2e8f0",
    border: "1px solid #334155",
    lineHeight: 1.7,
    whiteSpace: "pre-wrap",
    wordBreak: "break-word",
    overflow: "auto",
    boxSizing: "border-box",
    margin: 0,
  },

  errorBox: {
    marginTop: "14px",
    padding: "12px 14px",
    borderRadius: "12px",
    background: "rgba(239,68,68,0.14)",
    border: "1px solid rgba(239,68,68,0.28)",
    color: "#fecaca",
  },

  rightPane: {
    background: "#0f172a",
    position: "relative",
    display: "flex",
    flexDirection: "column",
    justifyContent: "flex-start",
    boxSizing: "border-box",
    borderLeft: "1px solid rgba(255,255,255,0.06)",
  },

  rightTopBar: {
    width: "100%",
    display: "flex",
    alignItems: "center",
  },

  topRightLogo: {
    objectFit: "contain",
    borderRadius: "16px",
    background: "#ffffff",
    padding: "8px",
    boxSizing: "border-box",
    boxShadow: "0 10px 25px rgba(0,0,0,0.18)",
  },

  rightImageWrap: {
    flex: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },

  rightMainImage: {
    objectFit: "contain",
    background: "transparent",
    boxSizing: "border-box",
    filter: "drop-shadow(0 16px 28px rgba(0,0,0,0.25))",
  },
};

export default App;