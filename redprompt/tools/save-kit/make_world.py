#!/usr/bin/env python3
"""RedPrompt: build a per-tier world save from a template (locked/unlocked),
patching only spawn name/position/money, then resealing. Core owns canonical state."""
import sys, argparse
sys.path.insert(0, __file__.rsplit('/',1)[0])
from vcsave import VCSave
def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('template'); ap.add_argument('out')
    ap.add_argument('--name'); ap.add_argument('--money', type=int)
    ap.add_argument('--pos', help='x,y,z')
    a=ap.parse_args()
    s=VCSave.load(a.template)
    if a.money is not None: s.set_money(a.money)
    if a.pos: x,y,z=[float(v) for v in a.pos.split(',')]; s.set_position(x,y,z)
    s.save(a.out)
    r=VCSave.load(a.out)
    print("ok:", r.save_name, "lvl",r.curr_level, "$",r.money, "pos",r.position, "checksum",r.verify()[2])
if __name__=="__main__": main()
