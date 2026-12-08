"""Make the next check traceable to a local failure or a measured discovery channel."""


def next_actions(stages, signals):
    actions = []
    for name, stage in stages.items():
        for issue in stage["issues"]:
            actions.append({"source": name, "path": issue["path"], "evidence": issue["detail"], "action": issue["action"]})
    if not signals or not signals.get("windows"):
        return actions
    window = signals["windows"][-1]
    tested = {c.get("expectedPath") for c in stages["browser"].get("cases", [])}
    gsc = signals.get("searchConsole", {})
    if gsc.get("state") == "observed":
        candidates = [r for r in gsc["rows"] if r["impressions"] and not r["clicks"] and r["path"] not in tested]
        if candidates:
            item = max(candidates, key=lambda r: r["impressions"])
            actions.append({"source": "Search Console", "path": item["path"],
                            "evidence": f"{gsc['start']} – {gsc['end']} · {item['query']} · {item['impressions']} 次展示，0 次点击。",
                            "action": "核对该搜索词与标题、摘要和正文是否匹配，再用原词复测。"})
    for channel in ("AI", "Organic Search"):
        entry = window["entries"].get(channel, {})
        if entry.get("state") != "observed":
            continue
        for item in entry["pages"]:
            path = item["path"]
            if path in tested or not any(s in path for s in ("/blogs/", "/learn/", "/notes/", "/build/")):
                continue
            actions.append({"source": channel, "path": path,
                            "evidence": f"{window['start']} – {window['end']} · {item['sessions']} 次 {channel} 入口会话，现有问句尚未覆盖。",
                            "action": "从原文选一个读者会问的问题，加入双语检索用例，记录原文排名。"})
            tested.add(path)
            break
    return actions


def signal_lines(signals):
    if not signals:
        return ["尚未采集线上指标。"]
    lines = [f"来源为已上线的网站 · 读取于 {signals['observedAt'][:10]} · Rybbit 时区 {signals['timeZone']}", ""]
    if signals.get("windows"):
        end = signals["windows"][-1]["end"]
        lines += [f"最近一个窗口截至 {end}。以下来源会话按渠道统计。", "",
                  "| 时间段 | 自然搜索会话 | AI 引荐会话 | 页面浏览 |", "| --- | ---: | ---: | ---: |"]
        for w in signals["windows"]:
            r, t = w["referrals"], w["traffic"]
            lines.append(f"| {w['start']} – {w['end']} | {r.get('organicSearchSessions', '未知')} | "
                         f"{r.get('aiReferralSessions', '未知')} | {t.get('pageviews', '未知')} |")
    gsc = signals.get("searchConsole", {})
    google = {"observed": "已取得查询与页面数据", "not-connected": "本站尚未连接", "unavailable": "暂时无法读取"}
    lines += ["", "Google Search Console · " + google.get(gsc.get("state"), "暂无数据")]
    return lines
