"""Streamlit demo / internal tool.  Run:  streamlit run app.py"""
import io

import pandas as pd
import streamlit as st

from src.analyzer import DPRAnalyzer

st.set_page_config(page_title="DPR Quality & Risk Analyzer", layout="wide")
st.title("DPR Quality & Risk Analyzer")


@st.cache_resource
def load():
    return DPRAnalyzer.load()


try:
    analyzer = load()
except FileNotFoundError:
    st.error("Models not found. Run `python train.py` first.")
    st.stop()

upload = st.file_uploader("Upload a DPR (PDF or TXT)", type=["pdf", "txt"])
pasted = st.text_area("...or paste DPR text", height=200)

text = pasted
if upload is not None:
    if upload.name.lower().endswith(".pdf"):
        from pypdf import PdfReader
        text = "\n".join((p.extract_text() or "") for p in PdfReader(io.BytesIO(upload.read())).pages)
    else:
        text = upload.read().decode("utf-8", errors="ignore")

if st.button("Analyze", type="primary") and text.strip():
    try:
        r = analyzer.analyze(text)
    except ValueError as e:
        st.warning(str(e))
        st.stop()
    c1, c2, c3, c4 = st.columns(4)
    c1.metric("Quality score", f"{r['quality_score']}/100")
    c2.metric("Grade", r["quality_grade"])
    c3.metric("Consistency", f"{r['consistency_score']}/100")
    c4.metric("Risk level", r["risk_level"])

    left, right = st.columns(2)
    with left:
        st.subheader("Risk probabilities")
        st.bar_chart(pd.Series(r["risk_probabilities"]))
        st.subheader("Section coverage")
        st.dataframe(pd.DataFrame({"present": r["section_coverage"]}))
    with right:
        st.subheader("Consistency issues")
        for i in r["consistency_issues"] or ["No issues found."]:
            st.write(f"- {i}")
        st.subheader("Recommendations")
        for i in r["recommendations"] or ["None."]:
            st.write(f"- {i}")
        st.subheader("Top risk drivers")
        st.dataframe(pd.DataFrame(r["risk_drivers"]))
