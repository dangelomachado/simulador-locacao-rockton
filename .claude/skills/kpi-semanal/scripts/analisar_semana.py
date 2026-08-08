#!/usr/bin/env python3
"""Motor de análise do ritual semanal de KPIs.

Lê o catálogo de KPIs (JSON) e a série de valores medidos (CSV), calcula
atingimento de meta, variação semana-a-semana, desvio da média das 4 semanas
anteriores e sequências de melhora/piora, e emite um relatório em Markdown
(ou o JSON bruto, para quem quiser montar o próprio texto).

Uso:
    python3 analisar_semana.py --catalogo dados/kpi-semanal/kpis.json \
                               --valores  dados/kpi-semanal/valores.csv \
                               [--semana 2026-W32] [--empresa bluevix] \
                               [--formato md|json] [--saida relatorio.md]

Sem --semana, usa a semana mais recente presente no CSV.
Sem dependências externas: só a biblioteca padrão do Python 3.9+.
"""

from __future__ import annotations

import argparse
import csv
import json
import re
import sys
from datetime import date
from pathlib import Path

JANELA_MEDIA = 4  # semanas anteriores usadas na média móvel
TOLERANCIA_AMARELO_PADRAO = 0.9
RUIDO_WOW = 0.005  # variações abaixo de 0,5% são tratadas como estabilidade

SEMANA_RE = re.compile(r"^(\d{4})-W(\d{1,2})$")


# --------------------------------------------------------------------------- #
# Semanas ISO
# --------------------------------------------------------------------------- #

def parse_semana(rotulo: str) -> tuple[int, int]:
    """Converte "2026-W32" em (2026, 32). Levanta ValueError se malformado."""
    m = SEMANA_RE.match(rotulo.strip().upper())
    if not m:
        raise ValueError(f"semana inválida: {rotulo!r} (esperado formato 2026-W32)")
    ano, semana = int(m.group(1)), int(m.group(2))
    if not 1 <= semana <= 53:
        raise ValueError(f"semana fora do intervalo 1-53: {rotulo!r}")
    return ano, semana


def formata_semana(chave: tuple[int, int]) -> str:
    return f"{chave[0]}-W{chave[1]:02d}"


def periodo_da_semana(chave: tuple[int, int]) -> str:
    """Retorna "06/08 a 12/08/2026" para a semana ISO informada."""
    ano, semana = chave
    try:
        inicio = date.fromisocalendar(ano, semana, 1)
        fim = date.fromisocalendar(ano, semana, 7)
    except ValueError:
        return "período indeterminado"
    return f"{inicio:%d/%m} a {fim:%d/%m/%Y}"


# --------------------------------------------------------------------------- #
# Carga de dados
# --------------------------------------------------------------------------- #

def carregar_catalogo(caminho: Path) -> tuple[dict, dict]:
    dados = json.loads(caminho.read_text(encoding="utf-8"))
    empresas = {e["id"]: e for e in dados.get("empresas", [])}
    kpis = {}
    for kpi in dados.get("kpis", []):
        if kpi["id"] in kpis:
            raise ValueError(f"KPI duplicado no catálogo: {kpi['id']}")
        if kpi["direcao"] not in ("maior_melhor", "menor_melhor"):
            raise ValueError(
                f"direção inválida em {kpi['id']}: {kpi['direcao']!r} "
                "(use maior_melhor ou menor_melhor)"
            )
        if kpi["empresa"] not in empresas:
            raise ValueError(
                f"KPI {kpi['id']} referencia empresa desconhecida: {kpi['empresa']!r}"
            )
        kpis[kpi["id"]] = kpi
    return empresas, kpis


def carregar_valores(caminho: Path, kpis: dict) -> tuple[dict, list[str]]:
    """Devolve {kpi_id: {(ano, semana): {"valor": float, "meta": float|None}}}."""
    series: dict[str, dict[tuple[int, int], dict]] = {}
    avisos: list[str] = []
    with caminho.open(encoding="utf-8-sig", newline="") as fh:
        leitor = csv.DictReader(fh)
        obrigatorias = {"semana", "kpi_id", "valor"}
        faltando = obrigatorias - set(leitor.fieldnames or [])
        if faltando:
            raise ValueError(
                f"{caminho}: colunas ausentes no CSV: {', '.join(sorted(faltando))}"
            )
        for n, linha in enumerate(leitor, start=2):
            kpi_id = (linha.get("kpi_id") or "").strip()
            if not kpi_id or kpi_id.startswith("#"):
                continue
            if kpi_id not in kpis:
                avisos.append(f"linha {n}: KPI fora do catálogo, ignorado ({kpi_id})")
                continue
            try:
                chave = parse_semana(linha["semana"])
            except ValueError as erro:
                avisos.append(f"linha {n}: {erro}")
                continue
            bruto = (linha.get("valor") or "").strip()
            if bruto == "":
                continue  # medição ainda não coletada
            try:
                valor = float(bruto.replace(".", "").replace(",", ".")
                              if "," in bruto else bruto)
            except ValueError:
                avisos.append(f"linha {n}: valor não numérico ({bruto!r}), ignorado")
                continue
            meta_linha = (linha.get("meta") or "").strip()
            meta = None
            if meta_linha:
                try:
                    meta = float(meta_linha.replace(".", "").replace(",", ".")
                                 if "," in meta_linha else meta_linha)
                except ValueError:
                    avisos.append(f"linha {n}: meta não numérica ({meta_linha!r}), usando a do catálogo")
            series.setdefault(kpi_id, {})[chave] = {"valor": valor, "meta": meta}
    return series, avisos


# --------------------------------------------------------------------------- #
# Cálculos
# --------------------------------------------------------------------------- #

def atingimento(valor: float, meta: float | None, direcao: str) -> float | None:
    """Razão realizado/esperado, sempre orientada de modo que 1,0 = meta batida."""
    if meta is None:
        return None
    if direcao == "maior_melhor":
        if meta == 0:
            return None
        return valor / meta
    if valor == 0:
        return None if meta == 0 else 2.0  # zero num KPI "menor é melhor" é o ideal
    return meta / valor


def classifica(atg: float | None, tolerancia: float) -> str:
    if atg is None:
        return "sem_meta"
    if atg >= 1.0:
        return "verde"
    if atg >= tolerancia:
        return "amarelo"
    return "vermelho"


def melhorou(atual: float, anterior: float, direcao: str) -> int:
    """1 = melhorou, -1 = piorou, 0 = estável (dentro do ruído)."""
    if anterior == 0:
        delta = atual - anterior
    else:
        delta = (atual - anterior) / abs(anterior)
    if abs(delta) < RUIDO_WOW:
        return 0
    sinal = 1 if delta > 0 else -1
    return sinal if direcao == "maior_melhor" else -sinal


def sequencia(historico: list[tuple[tuple[int, int], float]], direcao: str) -> tuple[int, int]:
    """Conta semanas consecutivas na mesma direção até a mais recente.

    Retorna (sinal, quantidade) — sinal 1 melhora, -1 piora, 0 sem sequência.
    """
    if len(historico) < 2:
        return 0, 0
    sinal_ref = melhorou(historico[-1][1], historico[-2][1], direcao)
    if sinal_ref == 0:
        return 0, 0
    n = 1
    for i in range(len(historico) - 2, 0, -1):
        if melhorou(historico[i][1], historico[i - 1][1], direcao) == sinal_ref:
            n += 1
        else:
            break
    return sinal_ref, n


def analisar_kpi(kpi: dict, serie: dict, semana_ref: tuple[int, int]) -> dict | None:
    if semana_ref not in serie:
        return None
    anteriores = sorted(k for k in serie if k < semana_ref)
    historico = [(k, serie[k]["valor"]) for k in anteriores] + \
                [(semana_ref, serie[semana_ref]["valor"])]

    valor = serie[semana_ref]["valor"]
    meta = serie[semana_ref]["meta"]
    if meta is None:
        meta = kpi.get("meta")
    tolerancia = kpi.get("tolerancia_amarelo", TOLERANCIA_AMARELO_PADRAO)

    atg = atingimento(valor, meta, kpi["direcao"])
    janela = [serie[k]["valor"] for k in anteriores[-JANELA_MEDIA:]]
    media = sum(janela) / len(janela) if janela else None

    anterior = serie[anteriores[-1]]["valor"] if anteriores else None
    wow_pct = None
    if anterior is not None and anterior != 0:
        wow_pct = (valor - anterior) / abs(anterior)

    desvio_media = None
    if media is not None and media != 0:
        desvio_media = (valor - media) / abs(media)

    sinal, n_semanas = sequencia(historico, kpi["direcao"])

    return {
        "id": kpi["id"],
        "nome": kpi["nome"],
        "empresa": kpi["empresa"],
        "categoria": kpi.get("categoria", "geral"),
        "tipo": kpi.get("tipo", "lagging"),
        "dono": kpi.get("dono"),
        "unidade": kpi["unidade"],
        "direcao": kpi["direcao"],
        "valor": valor,
        "meta": meta,
        "atingimento": atg,
        "status": classifica(atg, tolerancia),
        "valor_anterior": anterior,
        "wow_pct": wow_pct,
        # wow_sinal: 1 melhorou / -1 piorou (respeita a direção do KPI).
        # wow_sinal_bruto: sinal aritmético da variação, usado só na seta da tabela.
        "wow_sinal": melhorou(valor, anterior, kpi["direcao"]) if anterior is not None else 0,
        "wow_sinal_bruto": 0 if not wow_pct or abs(wow_pct) < RUIDO_WOW
                           else (1 if wow_pct > 0 else -1),
        "media_4s": media,
        "desvio_media_pct": desvio_media,
        "sequencia_sinal": sinal,
        "sequencia_semanas": n_semanas,
        "semanas_de_historico": len(historico),
    }


# --------------------------------------------------------------------------- #
# Formatação
# --------------------------------------------------------------------------- #

FAROL = {"verde": "🟢", "amarelo": "🟡", "vermelho": "🔴", "sem_meta": "⚪"}


def fmt_numero(valor: float, casas: int = 0) -> str:
    texto = f"{valor:,.{casas}f}"
    return texto.translate(str.maketrans({",": ".", ".": ","}))


def fmt_valor(valor: float | None, unidade: str) -> str:
    if valor is None:
        return "—"
    if unidade == "BRL":
        if abs(valor) >= 1_000_000:
            return f"R$ {fmt_numero(valor / 1_000_000, 2)}M"
        if abs(valor) >= 1_000:
            return f"R$ {fmt_numero(valor / 1_000, 1)}k"
        return f"R$ {fmt_numero(valor, 2)}"
    if unidade == "%":
        return f"{fmt_numero(valor, 1)}%"
    if unidade == "x":
        return f"{fmt_numero(valor, 2)}x"
    if unidade == "un":
        return fmt_numero(valor, 0)
    return f"{fmt_numero(valor, 1)} {unidade}"


def fmt_pct(fracao: float | None, com_sinal: bool = True) -> str:
    if fracao is None:
        return "—"
    pct = fracao * 100
    sinal = "+" if com_sinal and pct > 0 else ""
    return f"{sinal}{fmt_numero(pct, 1)}%"


def seta(sinal: int) -> str:
    return {1: "▲", -1: "▼", 0: "▬"}[sinal]


# --------------------------------------------------------------------------- #
# Relatório
# --------------------------------------------------------------------------- #

def gerar_alertas(analises: list[dict]) -> tuple[list[dict], list[dict]]:
    """Separa o que exige ação (críticos) do que merece comemoração."""
    criticos, destaques = [], []
    for a in analises:
        motivos = []
        if a["status"] == "vermelho":
            motivos.append(f"{fmt_pct(a['atingimento'], com_sinal=False)} da meta")
        if a["sequencia_sinal"] == -1 and a["sequencia_semanas"] >= 3:
            motivos.append(f"{a['sequencia_semanas']} semanas seguidas piorando")
        if a["desvio_media_pct"] is not None and a["wow_sinal"] == -1 \
                and abs(a["desvio_media_pct"]) >= 0.2:
            motivos.append(f"{fmt_pct(a['desvio_media_pct'])} vs média de 4 semanas")
        if motivos:
            criticos.append({**a, "motivos": motivos})
            continue

        bons = []
        if a["status"] == "verde" and a["atingimento"] and a["atingimento"] >= 1.1:
            bons.append(f"{fmt_pct(a['atingimento'], com_sinal=False)} da meta")
        if a["sequencia_sinal"] == 1 and a["sequencia_semanas"] >= 3:
            bons.append(f"{a['sequencia_semanas']} semanas seguidas melhorando")
        if bons:
            destaques.append({**a, "motivos": bons})

    criticos.sort(key=lambda a: (a["atingimento"] if a["atingimento"] is not None else 9))
    destaques.sort(key=lambda a: -(a["atingimento"] or 0))
    return criticos, destaques


def linha_tabela(a: dict) -> str:
    tendencia = "—"
    if a["sequencia_sinal"] != 0 and a["sequencia_semanas"] >= 2:
        rotulo = "melhora" if a["sequencia_sinal"] == 1 else "piora"
        tendencia = f"{a['sequencia_semanas']}s de {rotulo}"
    return (
        f"| {FAROL[a['status']]} {a['nome']} "
        f"| {fmt_valor(a['valor'], a['unidade'])} "
        f"| {fmt_valor(a['meta'], a['unidade'])} "
        f"| {fmt_pct(a['atingimento'], com_sinal=False)} "
        f"| {seta(a['wow_sinal_bruto'])} {fmt_pct(a['wow_pct'])} "
        f"| {fmt_valor(a['media_4s'], a['unidade'])} "
        f"| {tendencia} |"
    )


def placar(analises: list[dict]) -> str:
    total = len(analises)
    if not total:
        return "sem KPIs medidos"
    contagem = {"verde": 0, "amarelo": 0, "vermelho": 0, "sem_meta": 0}
    for a in analises:
        contagem[a["status"]] += 1
    partes = [f"{FAROL[s]} {contagem[s]}" for s in ("verde", "amarelo", "vermelho")
              if contagem[s]]
    if contagem["sem_meta"]:
        partes.append(f"{FAROL['sem_meta']} {contagem['sem_meta']}")
    com_meta = [a["atingimento"] for a in analises if a["atingimento"] is not None]
    media = sum(com_meta) / len(com_meta) if com_meta else None
    sufixo = f" · atingimento médio {fmt_pct(media, com_sinal=False)}" if media else ""
    return " ".join(partes) + sufixo


def gerar_markdown(semana: tuple[int, int], empresas: dict,
                   por_empresa: dict[str, list[dict]],
                   sem_dados: list[dict], avisos: list[str]) -> str:
    todas = [a for lista in por_empresa.values() for a in lista]
    criticos, destaques = gerar_alertas(todas)

    L: list[str] = []
    L.append(f"# Relatório semanal de KPIs — {formata_semana(semana)}")
    L.append("")
    L.append(f"**Período:** {periodo_da_semana(semana)}  ")
    L.append(f"**Consolidado:** {placar(todas)}")
    L.append("")

    if criticos:
        L.append("## 🚨 Exige ação nesta semana")
        L.append("")
        for a in criticos[:10]:
            emp = empresas[a["empresa"]]["nome"]
            dono = f" — _{a['dono']}_" if a.get("dono") else ""
            L.append(
                f"- **{emp} · {a['nome']}**: {fmt_valor(a['valor'], a['unidade'])} "
                f"(meta {fmt_valor(a['meta'], a['unidade'])}) — "
                f"{'; '.join(a['motivos'])}.{dono}"
            )
        L.append("")

    if destaques:
        L.append("## ✅ Destaques positivos")
        L.append("")
        for a in destaques[:6]:
            emp = empresas[a["empresa"]]["nome"]
            L.append(f"- **{emp} · {a['nome']}**: {fmt_valor(a['valor'], a['unidade'])} — "
                     f"{'; '.join(a['motivos'])}.")
        L.append("")

    L.append("## Painel por empresa")
    L.append("")
    for emp_id, lista in por_empresa.items():
        L.append(f"### {empresas[emp_id]['nome']}")
        L.append("")
        L.append(f"_{placar(lista)}_")
        L.append("")
        L.append("| KPI | Semana | Meta | Atingimento | vs. semana anterior | Média 4s | Tendência |")
        L.append("|---|---:|---:|---:|---:|---:|---|")
        ordem = {"vermelho": 0, "amarelo": 1, "sem_meta": 2, "verde": 3}
        for a in sorted(lista, key=lambda a: (ordem[a["status"]], a["nome"])):
            L.append(linha_tabela(a))
        L.append("")

    if sem_dados:
        L.append("## ⚠️ KPIs sem medição nesta semana")
        L.append("")
        for kpi in sem_dados:
            L.append(f"- {empresas[kpi['empresa']]['nome']} · {kpi['nome']}"
                     + (f" — _{kpi['dono']}_" if kpi.get("dono") else ""))
        L.append("")
        L.append("> Um KPI sem número é um KPI sem dono. Cobre a coleta antes da reunião.")
        L.append("")

    L.append("## Pauta sugerida para a reunião")
    L.append("")
    if criticos:
        for a in criticos[:5]:
            L.append(f"1. {empresas[a['empresa']]['nome']} — por que **{a['nome']}** está em "
                     f"{fmt_pct(a['atingimento'], com_sinal=False)} da meta, e qual a ação "
                     f"até a próxima semana?")
    else:
        L.append("1. Nenhum KPI em vermelho. Revisar se as metas ainda estão desafiadoras.")
    L.append("")

    if avisos:
        L.append("---")
        L.append("")
        L.append("<details><summary>Avisos de carga dos dados</summary>")
        L.append("")
        for aviso in avisos:
            L.append(f"- {aviso}")
        L.append("")
        L.append("</details>")
        L.append("")

    return "\n".join(L)


# --------------------------------------------------------------------------- #

def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(description="Analisa os KPIs da semana.")
    p.add_argument("--catalogo", type=Path, default=Path("dados/kpi-semanal/kpis.json"))
    p.add_argument("--valores", type=Path, default=Path("dados/kpi-semanal/valores.csv"))
    p.add_argument("--semana", help="Semana ISO, ex. 2026-W32. Padrão: a mais recente.")
    p.add_argument("--empresa", action="append",
                   help="Filtra por empresa (repetível). Padrão: todas.")
    p.add_argument("--formato", choices=("md", "json"), default="md")
    p.add_argument("--saida", type=Path, help="Arquivo de saída. Padrão: stdout.")
    args = p.parse_args(argv)

    try:
        empresas, kpis = carregar_catalogo(args.catalogo)
        series, avisos = carregar_valores(args.valores, kpis)
    except (OSError, ValueError, json.JSONDecodeError) as erro:
        print(f"erro: {erro}", file=sys.stderr)
        return 1

    semanas = {k for serie in series.values() for k in serie}
    if not semanas:
        print("erro: nenhum valor de KPI encontrado no CSV.", file=sys.stderr)
        return 1

    if args.semana:
        try:
            semana_ref = parse_semana(args.semana)
        except ValueError as erro:
            print(f"erro: {erro}", file=sys.stderr)
            return 1
        if semana_ref not in semanas:
            print(f"erro: semana {args.semana} não tem medições. "
                  f"Disponíveis: {', '.join(formata_semana(s) for s in sorted(semanas))}",
                  file=sys.stderr)
            return 1
    else:
        semana_ref = max(semanas)

    alvo = set(args.empresa) if args.empresa else set(empresas)
    desconhecidas = alvo - set(empresas)
    if desconhecidas:
        print(f"erro: empresa desconhecida: {', '.join(sorted(desconhecidas))}. "
              f"Disponíveis: {', '.join(sorted(empresas))}", file=sys.stderr)
        return 1

    por_empresa: dict[str, list[dict]] = {e: [] for e in empresas if e in alvo}
    sem_dados: list[dict] = []
    for kpi in kpis.values():
        if kpi["empresa"] not in alvo:
            continue
        analise = analisar_kpi(kpi, series.get(kpi["id"], {}), semana_ref)
        if analise is None:
            sem_dados.append(kpi)
        else:
            por_empresa[kpi["empresa"]].append(analise)
    por_empresa = {e: lista for e, lista in por_empresa.items() if lista}

    if args.formato == "json":
        todas = [a for lista in por_empresa.values() for a in lista]
        criticos, destaques = gerar_alertas(todas)
        saida = json.dumps({
            "semana": formata_semana(semana_ref),
            "periodo": periodo_da_semana(semana_ref),
            "empresas": empresas,
            "kpis": todas,
            "criticos": criticos,
            "destaques": destaques,
            "sem_medicao": [{"id": k["id"], "nome": k["nome"], "empresa": k["empresa"]}
                            for k in sem_dados],
            "avisos": avisos,
        }, ensure_ascii=False, indent=2)
    else:
        saida = gerar_markdown(semana_ref, empresas, por_empresa, sem_dados, avisos)

    if args.saida:
        args.saida.parent.mkdir(parents=True, exist_ok=True)
        args.saida.write_text(saida + "\n", encoding="utf-8")
        print(f"relatório gravado em {args.saida}", file=sys.stderr)
    else:
        print(saida)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
