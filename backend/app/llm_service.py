import json
import re
from typing import List, Tuple
from openai import OpenAI
from anthropic import Anthropic
from diff_match_patch import diff_match_patch

from .models import LLMConfig, LLMProvider, Change, ReviewResult


SYSTEM_PROMPT = """You are a professional document reviewer and editor. Your task is to review the document based on the user's instructions and provide a revised version.

IMPORTANT: You must respond with ONLY a valid JSON object in the following format, with no additional text before or after:

{
    "reviewed_text": "The complete revised document text with all your suggested changes applied",
    "summary": "A brief summary of the changes you made and why"
}

Rules:
1. Apply the user's review instructions to improve the document
2. Make meaningful changes based on the review criteria
3. Preserve the overall structure and intent of the document
4. The reviewed_text should be the COMPLETE document with changes applied
5. Do NOT include any markdown formatting, code blocks, or explanations outside the JSON
6. Ensure the JSON is properly escaped and valid"""


def get_openai_review(client: OpenAI, model: str, document: str, prompt: str) -> Tuple[str, str]:
    """Get document review from OpenAI."""
    response = client.chat.completions.create(
        model=model,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {
                "role": "user",
                "content": f"Review Instructions:\n{prompt}\n\nDocument to review:\n{document}",
            },
        ],
        temperature=0.3,
        max_tokens=4096,
    )

    content = response.choices[0].message.content.strip()
    return parse_llm_response(content)


def get_anthropic_review(client: Anthropic, model: str, document: str, prompt: str) -> Tuple[str, str]:
    """Get document review from Anthropic."""
    response = client.messages.create(
        model=model,
        max_tokens=4096,
        messages=[
            {
                "role": "user",
                "content": f"{SYSTEM_PROMPT}\n\nReview Instructions:\n{prompt}\n\nDocument to review:\n{document}",
            },
        ],
    )

    content = response.content[0].text.strip()
    return parse_llm_response(content)


def parse_llm_response(content: str) -> Tuple[str, str]:
    """Parse the LLM response to extract reviewed text and summary."""
    # Try to extract JSON from the response
    try:
        # First, try direct JSON parsing
        data = json.loads(content)
        return data.get("reviewed_text", ""), data.get("summary", "")
    except json.JSONDecodeError:
        pass

    # Try to find JSON in the response (might be wrapped in markdown code blocks)
    json_match = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", content, re.DOTALL)
    if json_match:
        try:
            data = json.loads(json_match.group(1))
            return data.get("reviewed_text", ""), data.get("summary", "")
        except json.JSONDecodeError:
            pass

    # Try to find raw JSON object
    json_match = re.search(r"\{.*\"reviewed_text\".*\}", content, re.DOTALL)
    if json_match:
        try:
            data = json.loads(json_match.group(0))
            return data.get("reviewed_text", ""), data.get("summary", "")
        except json.JSONDecodeError:
            pass

    # If all parsing fails, return the content as-is
    return content, "Review completed. Unable to parse structured response."


def compute_changes(original: str, reviewed: str) -> List[Change]:
    """Compute the changes between original and reviewed text using diff-match-patch."""
    dmp = diff_match_patch()
    diffs = dmp.diff_main(original, reviewed)
    dmp.diff_cleanupSemantic(diffs)

    changes = []
    position = 0

    for op, text in diffs:
        if op == 0:  # Equal
            position += len(text)
        elif op == -1:  # Deletion
            changes.append(
                Change(
                    type="delete",
                    original_text=text,
                    new_text=None,
                    position=position,
                    length=len(text),
                )
            )
            position += len(text)
        elif op == 1:  # Insertion
            changes.append(
                Change(
                    type="insert",
                    original_text=None,
                    new_text=text,
                    position=position,
                    length=0,
                )
            )

    return changes


async def review_document(document_text: str, prompt: str, llm_config: LLMConfig) -> ReviewResult:
    """Review a document using the configured LLM."""
    if llm_config.provider == LLMProvider.OPENAI:
        client = OpenAI(api_key=llm_config.api_key)
        model = llm_config.model or "gpt-4o"
        reviewed_text, summary = get_openai_review(client, model, document_text, prompt)
    elif llm_config.provider == LLMProvider.ANTHROPIC:
        client = Anthropic(api_key=llm_config.api_key)
        model = llm_config.model or "claude-sonnet-4-20250514"
        reviewed_text, summary = get_anthropic_review(client, model, document_text, prompt)
    else:
        raise ValueError(f"Unsupported LLM provider: {llm_config.provider}")

    # Compute changes between original and reviewed text
    changes = compute_changes(document_text, reviewed_text)

    return ReviewResult(
        original_text=document_text,
        reviewed_text=reviewed_text,
        changes=changes,
        summary=summary,
    )
