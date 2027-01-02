"""Every <style> block in test/index.html: no stray "}" and nothing left open (v2211: half a two-line rule was left behind when old CSS was deleted; browsers skip it quietly, Unity
applied the next rule to everything). python3 dev/tests/css_balance.py [FILE]"""
import re, sys
s = open(sys.argv[1] if len(sys.argv) > 1 else "test/index.html", encoding="utf8").read(); bad = 0
for m in re.finditer(r"<style[^>]*>([\s\S]*?)</style>", s):
    if "${" in m.group(1)[:2000]: continue
    c, d, line = re.sub(r"/\*[\s\S]*?\*/", lambda x: "\n" * x.group(0).count("\n"), m.group(1)), 0, s.count("\n", 0, m.start()) + 1
    c = re.sub(r"\"[^\"\n]*\"|'[^'\n]*'|url\([^)]*\)", "x", c)
    for ln, t in enumerate(c.split("\n")):
        for ch in t:
            if ch == "{": d += 1
            elif ch == "}":
                d -= 1
                if d < 0: print("stray } line", line + ln, t.strip()[:140]); bad += 1; d = 0
    if d: print("not closed:", d, "in the style block at line", line); bad += 1
print("FAIL" if bad else "ok - css braces balance"); sys.exit(1 if bad else 0)
