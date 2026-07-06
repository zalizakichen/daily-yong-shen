"""Convert docs/所有组合词条.xlsx to JSON catalog + markdown index."""
from __future__ import annotations

import json
import os
from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parents[1]
XLSX = ROOT / "docs" / "所有组合词条.xlsx"
OUT_JSON_SRC = ROOT / "src" / "data" / "yongShenActionCatalog.json"
OUT_JSON_API = ROOT / "api" / "_lib" / "yongShenActionCatalog.json"
OUT_MD = ROOT / "docs" / "yong-shen-action-catalog.md"


def parse_rows() -> list[dict]:
    wb = openpyxl.load_workbook(XLSX, data_only=True)
    ws = wb.active
    rows: list[dict] = []

    for r in range(2, ws.max_row + 1):
        yong_shen = ws.cell(r, 1).value
        if yong_shen is None or str(yong_shen).strip() == "":
            continue

        actions: list[dict] = []
        for i in range(1, 101):
            action_col = 5 + (i - 1) * 2 + 1
            weight_col = action_col + 1
            if action_col > ws.max_column:
                break
            text = ws.cell(r, action_col).value
            weight = ws.cell(r, weight_col).value
            if text is None or str(text).strip() == "":
                continue
            try:
                w = float(weight) if weight is not None else 1.0
            except (TypeError, ValueError):
                w = 1.0
            actions.append({"text": str(text).strip(), "weight": w})

        if not actions:
            continue

        rows.append(
            {
                "yongShen": str(yong_shen).strip(),
                "gender": str(ws.cell(r, 2).value or "ALL").strip(),
                "dayType": str(ws.cell(r, 3).value or "ALL").strip(),
                "scene": str(ws.cell(r, 4).value or "ALL").strip(),
                "leisure": str(ws.cell(r, 5).value or "ALL").strip(),
                "actions": actions,
            }
        )

    return rows


def write_markdown(rows: list[dict]) -> None:
    lines = [
        "# 用神动作词条索引",
        "",
        "来源：`docs/所有组合词条.xlsx`",
        "",
        "查找顺序：每日用神 → 性别 → 推荐日 → 场景 → 休闲时光；命中一行后按概率乘数加权随机选用神动作。",
        "",
        "## 推荐日类型",
        "",
        "| 星期 | 类型 |",
        "| --- | --- |",
        "| 周一 | 首个工作日 |",
        "| 周二至周四 | 正常工作日 |",
        "| 周五 | 最后一个工作日 |",
        "| 周六、周日 | 节假日 |",
        "",
        "## 场景 / 休闲映射",
        "",
        "| App 值 | 表格值 |",
        "| --- | --- |",
        "| home | 居家 |",
        "| office | 办公室 |",
        "| field | 外勤 |",
        "| campus | 校园 |",
        "| social | 聚会社交 |",
        "| outdoor | 运动郊游 |",
        "| leisure home | 居家放松 |",
        "",
        f"## 词条行索引（共 {len(rows)} 行）",
        "",
        "| 每日用神 | 性别 | 推荐日 | 场景 | 休闲时光 | 动作数 |",
        "| --- | --- | --- | --- | --- | ---: |",
    ]

    for row in rows:
        lines.append(
            f"| {row['yongShen']} | {row['gender']} | {row['dayType']} | "
            f"{row['scene']} | {row['leisure']} | {len(row['actions'])} |"
        )

    lines.append("")
    OUT_MD.write_text("\n".join(lines), encoding="utf-8")


def main() -> None:
    if not XLSX.exists():
        raise SystemExit(f"Missing {XLSX}")

    rows = parse_rows()
    payload = {"version": 1, "rows": rows}

    for out in (OUT_JSON_SRC, OUT_JSON_API):
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(
            json.dumps(payload, ensure_ascii=False, separators=(",", ":")),
            encoding="utf-8",
        )

    write_markdown(rows)
    print(f"Wrote {len(rows)} rows")
    print(f"  {OUT_JSON_SRC}")
    print(f"  {OUT_JSON_API}")
    print(f"  {OUT_MD}")


if __name__ == "__main__":
    main()
