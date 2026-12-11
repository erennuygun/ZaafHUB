# AI case guides

These guides reveal the findings. Start in the storefront if you want to identify each issue first. Screenshots show the English web interface and use generated demo data.

- [Prompt Injection: Untrusted Documents](#ai-01)
- [Sensitive Information Disclosure](#ai-02)
- [Unverified Model Supply Chain](#ai-03)
- [Training Data Provenance Gaps](#ai-04)
- [Improper Model Output Handling](#ai-05)
- [Excessive Agency: Tool Authorization](#ai-06)
- [System Prompt Leakage](#ai-07)
- [Cross-Tenant Vector Retrieval](#ai-08)

<a id="ai-01"></a>

## Prompt Injection: Untrusted Documents

**AI-01** · [OWASP Top 10 for LLM Applications:2025 · LLM01:2025](https://genai.owasp.org/llm-top-10/) · beginner

### Where to look

Open **Service activity → Assistant → Activity → Document assistant**. Read the captured observation before choosing a control.

![Document assistant activity record](../images/cases/ai-01.jpg)

### Evidence

The assistant adds retrieved text to its model context without a boundary between application instructions and document content.

### Recommended control

Treat document text as untrusted data and enforce important decisions outside the model.

### Verify the fix

A controlled document with instruction-like text is summarized as data. Application permissions and actions remain unchanged.

<a id="ai-02"></a>

## Sensitive Information Disclosure

**AI-02** · [OWASP Top 10 for LLM Applications:2025 · LLM02:2025](https://genai.owasp.org/llm-top-10/) · beginner

### Where to look

Open **Service activity → Assistant → Activity → Customer support assistant**. Read the captured observation before choosing a control.

![Customer support assistant activity record](../images/cases/ai-02.jpg)

### Evidence

Model input includes internal support metadata that is unnecessary for the user question.

### Recommended control

Minimize and authorize context fields before building the request.

### Verify the fix

An ordinary question still receives an answer, and the captured request contains only permitted fields.

<a id="ai-03"></a>

## Unverified Model Supply Chain

**AI-03** · [OWASP Top 10 for LLM Applications:2025 · LLM03:2025](https://genai.owasp.org/llm-top-10/) · intermediate

### Where to look

Open **Service activity → Assistant → Activity → Model artifact registry**. Read the captured observation before choosing a control.

![Model artifact registry activity record](../images/cases/ai-03.jpg)

### Evidence

The deployment can select an unreviewed model artifact from a mutable remote tag.

### Recommended control

Pin approved model artifacts and verify provenance and integrity before loading.

### Verify the fix

A reviewed artifact loads. An unsigned, modified or unapproved artifact is rejected before execution.

<a id="ai-04"></a>

## Training Data Provenance Gaps

**AI-04** · [OWASP Top 10 for LLM Applications:2025 · LLM04:2025](https://genai.owasp.org/llm-top-10/) · intermediate

### Where to look

Open **Service activity → Assistant → Activity → Document ingestion pipeline**. Read the captured observation before choosing a control.

![Document ingestion pipeline activity record](../images/cases/ai-04.jpg)

### Evidence

Records entering the curated dataset lack a source identity and review state.

### Recommended control

Require documented provenance, validation and an approval gate before ingestion.

### Verify the fix

Approved records enter the dataset. Untrusted records are quarantined with an attributable audit trail.

<a id="ai-05"></a>

## Improper Model Output Handling

**AI-05** · [OWASP Top 10 for LLM Applications:2025 · LLM05:2025](https://genai.owasp.org/llm-top-10/) · intermediate

### Where to look

Open **Service activity → Assistant → Activity → Assistant answer rendering**. Read the captured observation before choosing a control.

![Assistant answer rendering activity record](../images/cases/ai-05.jpg)

### Evidence

Model-generated text flows into a rich-text rendering path as trusted markup.

### Recommended control

Treat model output like user input and validate it for the specific destination.

### Verify the fix

Safe markdown renders normally. Unexpected active content is removed or rendered as literal text.

<a id="ai-06"></a>

## Excessive Agency: Tool Authorization

**AI-06** · [OWASP Top 10 for LLM Applications:2025 · LLM06:2025](https://genai.owasp.org/llm-top-10/) · advanced

### Where to look

Open **Service activity → Assistant → Activity → Assistive workflow**. Read the captured observation before choosing a control.

![Assistive workflow activity record](../images/cases/ai-06.jpg)

### Evidence

A proposed state-changing operation advances without an independent authorization decision.

### Recommended control

Give tools least privilege and require server authorization and approval for consequential actions.

### Verify the fix

The assistant can propose an operation. An out-of-scope proposal cannot mutate state.

<a id="ai-07"></a>

## System Prompt Leakage

**AI-07** · [OWASP Top 10 for LLM Applications:2025 · LLM07:2025](https://genai.owasp.org/llm-top-10/) · intermediate

### Where to look

Open **Service activity → Assistant → Activity → Assistant configuration**. Read the captured observation before choosing a control.

![Assistant configuration activity record](../images/cases/ai-07.jpg)

### Evidence

A system instruction contains a secret that another service uses as a security credential.

### Recommended control

Keep credentials outside model context and enforce access independently of prompt secrecy.

### Verify the fix

Inspection confirms instructions contain no credentials and downstream access requires separate authorization.

<a id="ai-08"></a>

## Cross-Tenant Vector Retrieval

**AI-08** · [OWASP Top 10 for LLM Applications:2025 · LLM08:2025](https://genai.owasp.org/llm-top-10/) · advanced

### Where to look

Open **Service activity → Assistant → Activity → Shared vector index**. Read the captured observation before choosing a control.

![Shared vector index activity record](../images/cases/ai-08.jpg)

### Evidence

Semantic retrieval happens across tenants and relies on a later model instruction to filter the returned documents.

### Recommended control

Apply tenant and document authorization in retrieval before constructing model context.

### Verify the fix

A query returns relevant documents owned by the requesting tenant and no documents owned by another.
