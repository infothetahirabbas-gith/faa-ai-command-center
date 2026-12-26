# FAA AI/ML Service (Module 27)

FastAPI scaffold: `/health`, `/forecast`, `/classify`, `/anomaly`.

Honest status: code ready in repo, not deployed on Vercel. Vercel does not run
permanent Python workers. Deploy on a container or VM host:

```bash
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000
```

Then set the service URL and shared secret in the Next.js server environment.
Train only on authorised real historical data. Validate on unseen data,
register versions in MLflow, explain with SHAP, monitor drift with Evidently,
never auto-deploy an untested model, never claim misleading accuracy.
Deep learning (PyTorch, Transformers, Sentence Transformers) only for
classification, multilingual intent, sentiment, document and anomaly tasks
where it beats statistical or scikit-learn baselines on real data.
