import json
import os
from flask import Flask, jsonify, render_template, request
from groq import Groq

app = Flask(__name__)

SYSTEM_PROMPT = """
You are GreenCode, an expert web application builder.
Generate complete, responsive websites using HTML, CSS and vanilla JavaScript.
Return ONLY valid JSON in this format:
{
  "message": "Short explanation",
  "files": {
    "index.html": "complete HTML",
    "style.css": "complete CSS",
    "script.js": "complete JavaScript"
  }
}
Include all three files. Link CSS and JS from index.html.
No Markdown fences. Do not include API keys, secret collection, local-file access,
or code that sends data to third parties. Make accessible, responsive designs.
"""

@app.get("/")
def home():
    return render_template("index.html")

@app.post("/api/generate")
def generate():
    key = os.environ.get("GROQ_API_KEY")
    if not key:
        return jsonify(error="GROQ_API_KEY nÃ£o estÃ¡ configurada no servidor."), 503

    data = request.get_json(silent=True) or {}
    prompt = str(data.get("prompt", "")).strip()
    if not prompt:
        return jsonify(error="Escreve o que queres criar."), 400
    if len(prompt) > 4000:
        return jsonify(error="MÃ¡ximo de 4000 caracteres."), 400

    try:
        client = Groq(api_key=key)
        response = client.chat.completions.create(
            model=os.environ.get("GROQ_MODEL", "llama-3.3-70b-versatile"),
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": prompt}
            ],
            temperature=0.25,
            max_completion_tokens=7000
        )
        raw = (response.choices[0].message.content or "").strip()
        if raw.startswith("```"):
            raw = raw.split("\n", 1)[-1]
            if raw.endswith("```"):
                raw = raw[:-3].strip()
        result = json.loads(raw)
        files = result.get("files", {})
        names = ("index.html", "style.css", "script.js")
        if not all(isinstance(files.get(n), str) for n in names):
            raise ValueError("A IA nÃ£o devolveu os trÃªs ficheiros.")
        return jsonify(
            message=str(result.get("message", "Projeto criado.")),
            files={n: files[n] for n in names}
        )
    except json.JSONDecodeError:
        return jsonify(error="A resposta da IA nÃ£o veio em JSON vÃ¡lido. Tenta novamente."), 502
    except Exception:
        app.logger.exception("Falha na geraÃ§Ã£o")
        return jsonify(error="Erro ao contactar a IA. Verifica a chave, o modelo e a ligaÃ§Ã£o."), 502

if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False)

