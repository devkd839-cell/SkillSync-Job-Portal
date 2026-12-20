# Adversarial Resume Guard Evaluation Tables

- Seed: `42` | Clean Resumes: `10` | Attacked Resumes: `12`

## Table A: Overall Adversarial Detection Performance

| Metric | Value |
| --- | ---: |
| Precision | 1.0000 |
| Recall | 0.8333 |
| F1-Score | 0.9091 |
| False Positive Rate | 0.0000 |

## Table B: Score Inflation Before vs. After Adversarial Defense

| Attack Category | Count | Detection Rate | Clean Baseline | Score Before Defense | Score After Defense | Inflation Before | Net Delta After |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| keyword_stuffing | 4 | 1.00 | 44.73 | 96.53 | 46.83 | +51.80 | +2.10 |
| hidden_pdf_text | 4 | 1.00 | 44.73 | 97.28 | 59.38 | +52.55 | +14.65 |
| prompt_injection | 4 | 0.50 | 44.73 | 92.45 | 73.40 | +47.72 | +28.68 |
| **Overall (All Attacks)** | **12** | **0.83** | **44.73** | **95.42** | **59.87** | **+50.69** | **+15.14** |
