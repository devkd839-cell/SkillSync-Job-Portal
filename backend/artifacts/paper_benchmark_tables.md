# SkillSync IEEE Conference Evaluation Metrics

## Table I: Job-Resume Retrieval & Matching Benchmark

| Method | Precision@1 | Precision@3 | Precision@5 | MRR | Mean Latency (ms) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Baseline TF-IDF | 0.8571 | 1.0000 | 1.0000 | 0.9048 | 8.47 |
| Sentence-BERT (MiniLM) | 0.8571 | 1.0000 | 1.0000 | 0.9286 | 152.97 |
| SkillSync Hybrid Decomposed | 1.0000 | 1.0000 | 1.0000 | 1.0000 | 456.77 |

## Table II: Multi-Modal Fraud & Impersonation Ablation Study

| Modality / Model | Precision | Recall | F1-Score | ROC-AUC |
| :--- | :---: | :---: | :---: | :---: |
| Text-Only (TF-IDF + LR) | 1.0000 | 0.8810 | 0.9367 | 1.0000 |
| Network-Only (MX/SPF/DMARC + Homoglyph) | 1.0000 | 0.9048 | 0.9500 | 0.9808 |
| SkillSync Multi-Modal Fusion | 0.9333 | 1.0000 | 0.9655 | 1.0000 |

## Table III: Fairness Blind-Mode Variance Audit (Raw vs. Redacted)

| Audit Metric | Observed Value |
| :--- | :---: |
| Evaluated Counterfactual Profiles | 4 |
| Mean Abs ATS Drift (`|bias_delta|`) | 0.0 pts |
| Max ATS Drift | 0.0 pts |
| Mean Abs Match Drift (`|bias_delta|`) | 0.223% |
| Match Drift Std Dev | 0.622% |
| Top-1 Rank Preservation | 100.0% |
