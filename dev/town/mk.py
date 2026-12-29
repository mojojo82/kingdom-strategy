import sys
def mk(n,label,notes):
    open(f'/mnt/user-data/outputs/town/p/town-{n}-v2-prompt.txt','w').write(f"""{label} v2. Follow outputs\\town-rules.txt (read it again first). Start from town_{n}_v1.blend, the untouched Meshy model with our camera and lights (its colour, roughness/metal and normal textures are inside; check which map is which before you wire anything). Its renders are town-{n}-v1-lit-nolines.png and town-{n}-v1-topdown.png. The concept for colours, lights and the look of the ground is town-{n}-concept.png. NAME = {n}.

What to fix on this one:
{notes}
Everything else on the building stays exactly as it is in v1.
""")
