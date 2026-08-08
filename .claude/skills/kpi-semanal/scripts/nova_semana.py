#!/usr/bin/env python3
"""Emite as linhas em branco de uma semana, prontas para preencher.

Uso:
    python3 nova_semana.py --semana 2026-W33 [--empresa bluevix] [--anexar]

Sem --anexar, imprime na tela (bom para colar numa planilha ou revisar antes).
Com --anexar, grava direto no fim do CSV de valores, pulando os KPIs que já
tiverem medição naquela semana.
"""

from __future__ import annotations

import argparse
import csv
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from analisar_semana import (  # noqa: E402
    carregar_catalogo, carregar_valores, formata_semana, parse_semana,
    periodo_da_semana,
)


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(description="Gera as linhas em branco da semana.")
    p.add_argument("--catalogo", type=Path, default=Path("dados/kpi-semanal/kpis.json"))
    p.add_argument("--valores", type=Path, default=Path("dados/kpi-semanal/valores.csv"))
    p.add_argument("--semana", required=True, help="Semana ISO, ex. 2026-W33")
    p.add_argument("--empresa", action="append", help="Filtra por empresa (repetível).")
    p.add_argument("--anexar", action="store_true",
                   help="Grava no CSV em vez de imprimir.")
    args = p.parse_args(argv)

    try:
        semana = parse_semana(args.semana)
        empresas, kpis = carregar_catalogo(args.catalogo)
        series, _ = carregar_valores(args.valores, kpis)
    except (OSError, ValueError) as erro:
        print(f"erro: {erro}", file=sys.stderr)
        return 1

    alvo = set(args.empresa) if args.empresa else set(empresas)
    desconhecidas = alvo - set(empresas)
    if desconhecidas:
        print(f"erro: empresa desconhecida: {', '.join(sorted(desconhecidas))}",
              file=sys.stderr)
        return 1

    pendentes = [
        kpi for kpi in kpis.values()
        if kpi["empresa"] in alvo and semana not in series.get(kpi["id"], {})
    ]
    if not pendentes:
        print(f"{formata_semana(semana)} já está com todos os KPIs medidos.",
              file=sys.stderr)
        return 0

    linhas = [{"semana": formata_semana(semana), "kpi_id": kpi["id"],
               "valor": "", "meta": ""} for kpi in pendentes]

    if args.anexar:
        with args.valores.open("a", encoding="utf-8", newline="") as fh:
            csv.DictWriter(fh, fieldnames=["semana", "kpi_id", "valor", "meta"]
                           ).writerows(linhas)
        print(f"{len(linhas)} KPIs adicionados em branco a {args.valores}",
              file=sys.stderr)
    else:
        escritor = csv.DictWriter(sys.stdout,
                                  fieldnames=["semana", "kpi_id", "valor", "meta"])
        escritor.writeheader()
        escritor.writerows(linhas)

    print(f"\n# {formata_semana(semana)} ({periodo_da_semana(semana)}) — "
          f"{len(linhas)} KPIs a coletar:", file=sys.stderr)
    for kpi in pendentes:
        dono = f" [{kpi['dono']}]" if kpi.get("dono") else ""
        print(f"#   {empresas[kpi['empresa']]['nome']} · {kpi['nome']} "
              f"({kpi['unidade']}){dono}", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
