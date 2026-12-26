"""FAA Module 27 Python AI service scaffold.

Honest status: code-ready FastAPI service, NOT deployed on Vercel.
Deploy on a Python host (container/VM) with DATABASE_URL and provider
credentials, then point the Next.js app at it. Statistical methods first;
deep learning only where it beats simpler models on real data.
No fabricated training data, no misleading accuracy.
"""
from statistics import mean, pstdev
from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI(title="FAA AI/ML Service", version="0.1.0")


class Series(BaseModel):
    label: str = "Revenue"
    series: list[float] = []


class TextIn(BaseModel):
    text: str


@app.get("/health")
def health():
    return {"status": "ok", "service": "faa-ai-service", "deployed": "python host required"}


@app.post("/forecast")
def forecast(body: Series):
    s = body.series
    if len(s) < 3:
        return {"label": body.label, "status": "Insufficient data", "estimate": None,
                "message": "Kam az kam 3 historical points chahiye. Fabricated data par training kabhi nahi."}
    n = len(s)
    xs = list(range(n))
    mx, my = mean(xs), mean(s)
    denom = sum((x - mx) ** 2 for x in xs) or 1
    slope = sum((x - mx) * (s[i] - my) for i, x in enumerate(xs)) / denom
    intercept = my - slope * mx
    estimate = max(0.0, intercept + slope * n)
    sd = pstdev([s[i] - (intercept + slope * i) for i in range(n)])
    return {"label": body.label, "status": "Estimate, never verified result",
            "estimate": round(estimate), "low": round(max(0.0, estimate - 1.28 * sd)),
            "high": round(estimate + 1.28 * sd), "points": n,
            "assumptions": "Linear trend on supplied historical data only",
            "accuracy": "Track forecast vs actual, no misleading percentage"}


@app.post("/classify")
def classify(body: TextIn):
    t = body.text.lower()
    for key, cat in [("umrah", "Umrah Enquiry"), ("visa", "Visa Enquiry"),
                     ("flight", "Flight Ticket Enquiry"), ("hotel", "Hotel Booking"),
                     ("insurance", "Travel Insurance"), ("complaint", "Complaint"),
                     ("payment", "Payment Enquiry")]:
        if key in t:
            return {"category": cat, "method": "rule baseline, ML model when real labelled data ready"}
    return {"category": "General Question", "method": "rule baseline"}


@app.post("/anomaly")
def anomaly(body: Series):
    s = body.series
    if len(s) < 4:
        return {"status": "Insufficient data", "anomalies": []}
    m, sd = mean(s), pstdev(s) or 1
    return {"status": "Mean plus/minus 2 SD control limits", "mean": round(m), "sd": round(sd),
            "anomalies": [i for i, v in enumerate(s) if abs(v - m) > 2 * sd]}
