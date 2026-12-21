"""Offline manifest / source files / rig graph / scene placements check."""
from pathlib import Path
import hashlib,json,xml.etree.ElementTree as ET

root=Path(__file__).resolve().parents[1]
m=json.loads((root/'ASSETS_V2.json').read_text(encoding='utf-8'))

def checked(rel):
    p=(root/rel).resolve()
    assert root in p.parents and p.is_file(), f'Invalid or missing: {rel}'
    return p

def load(rel):return json.loads(checked(rel).read_text(encoding='utf-8'))

assert m['schema_version']==2
for rel,sha in m['legacy']['files_sha256'].items():
    assert hashlib.sha256(checked(rel).read_bytes()).hexdigest()==sha, f'Legacy checksum mismatch: {rel}'
for k,a in m['assets'].items():checked(a['file'])
layer_count=0
for k,c in m['characters'].items():
    assert c['identity_locked'] and set(c['views'])=={'front','right','back'}
    for v,info in c['views'].items():
        checked(info['preview']);rig=load(info['rig']);assert rig['character_id']==k and rig['view']==v
        ids={l['id']:l for l in rig['layers']};assert len(ids)==len(rig['layers'])==info['parts']
        layer_count+=len(ids)
        for n,l in ids.items():
            checked(l['sprite']);visited={n};cur=l['parent']
            while cur!='root':
                assert cur in ids and cur not in visited, f'Broken/cyclic graph: {k}/{v}/{n}'
                visited.add(cur);cur=ids[cur]['parent']
        for slot in rig['slots'].values():assert slot['parent'] in ids
for v,face in m['faces'].items():
    for e in face['expressions'].values():checked(e['file']);assert e['suggested_mouth'] in face['mouths']
    for p in face['mouths'].values():checked(p)
for k,s in m['scenes'].items():
    for aspect,info in s.items():
        checked(info['preview']);scene=load(info['manifest']);assert scene['id']==f'scene/{k}/{aspect}'
        names={l['name'] for l in scene['layers']};assert len(names)==len(scene['layers'])
        for l in scene['layers']:checked(l['file'])
        for o in scene['placements']:assert o['asset_id'] in m['assets'] and o['layer'] in names
        W,H=scene['canvas'];assert W>0 and H>0
        for a in scene['anchors'].values():x,y=a['xy'];assert 0<=x<=W and 0<=y<=H
motions=load(m['motion_templates']['file'])['motions']
for key,mo in motions.items():
    assert mo['duration_sec']>0
    for track,kfs in mo['tracks'].items():
        assert all(0<=t<=1 for t,_ in kfs) and all(kfs[i][0]<=kfs[i+1][0] for i in range(len(kfs)-1))
for p in root.rglob('*.svg'):
    el=ET.parse(p).getroot();ids=[e.get('id') for e in el.iter() if e.get('id')]
    assert len(ids)==len(set(ids)),f'Duplicate SVG IDs: {p}'
assert layer_count==m['counts']['rig_layers']
print('PASS: legacy SHA-256, asset paths, rig hierarchy, expressions/mouths, scenes, keyframe timelines, SVG XML and unique ids.')
print(json.dumps(m['counts'],ensure_ascii=False,indent=2))
