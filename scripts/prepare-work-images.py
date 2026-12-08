"""Cut project covers and figures out of the source portfolio pages.

Source pages are rendered once into a scratch folder (see SRC below); this script crops
them into public/works/<slug>/ as web-sized JPEGs. Re-run after changing SPEC.
Run:  python scripts/prepare-work-images.py <pages_dir> <arch_dir> <exchange_docs_dir>
"""
import sys, os, json
from PIL import Image

pages, arch, exch = sys.argv[1:4]
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'works')

def A(n): return os.path.join(arch, f'a{n:02d}.jpg')
def V(n): return os.path.join(pages, f'p{n:02d}.jpg')
def X(name): return os.path.join(exch, 'diagrams', name)

# (source, crop box as fractions l,t,r,b or None, caption)
SPEC = {
 'the-grounds-creeper': dict(cover=(A(23), (.16, 0, .86, 1)), figs=[
   (A(17), None, 'Chuquicamata, Antofagasta, Chile. Individual project, July 2022.'),
   (A(18), None, 'Context: copper production, mining and rainfall distribution, population and GDP contribution.'),
   (A(19), None, 'The renovation of the mining cycle: a co-working system of nature, industry and communication.'),
   (A(20), None, 'Vernacular technique and industrial streamline: exploded materials and detailed section.'),
   (A(21), None, 'Typical room type-plan, linear common area and vertical extension of a single unit.'),
   (A(22), None, 'Community layout.'),
   (A(23), None, 'Community living environment.'),
   (A(24), None, 'Community infrastructural system, section across the contour of the mine.'),
   (A(25), None, 'Landscape, public complex, balcony and interior renders.')]),
 'the-urban-oasis': dict(cover=(A(29), (0, .08, 1, .92)), figs=[
   (A(26), None, 'Concept: a public swimming facility on a quarry site at Pyrmont, Sydney.'),
   (A(27), None, 'Urban mapping and site analysis; long section and context.'),
   (A(28), None, 'Renderings, pool typology sketches, structural diagram and detail section.'),
   (A(29), None, 'Final models of the folded-plate timber roof.')]),
 'the-townhub': dict(cover=(A(9), (.2, 0, .78, .78)), figs=[
   (A(8), None, 'Sydney Town Hall reimagined as a post-colonial democracy centre. October 2022.'),
   (A(9), None, 'The colonial facade read as division, then as container.'),
   (A(10), None, 'Formal analytical investigation: facade as interface, container and fusion.'),
   (A(11), None, 'Massing models and level 3 plan.'),
   (A(12), None, 'Exterior and interior renders.')]),
 'spears-to-hooks': dict(cover=(A(7), (.5, 0, 1, .74)), figs=[
   (A(3), None, 'Goat Island and Barangaroo, Sydney. Individual project, July 2022.'),
   (A(4), None, 'Sydney Harbour plan, timeline of Barangaroo and site analysis.'),
   (A(5), None, 'Fishing hooks and spear; the intertidal seascape.'),
   (A(6), None, 'Axonometric drawing of moments and interpretation of cultural symbols.'),
   (A(7), None, 'Physical models and moment renderings.')]),
 'the-mutation-field': dict(cover=(A(16), (0, 0, 1, .62)), figs=[
   (A(13), None, 'The Last Nuclear Bomb Memorial. Semipalatinsk Test Site, Kazakhstan, May 2022.'),
   (A(14), None, 'Nuclear explosions since 1949, radiation mapping and the Polygon.'),
   (A(15), None, 'Site plan and study of memory.'),
   (A(16), None, 'Birdview isometric render and three interior renders.')]),
 'green-belt': dict(cover=(A(43), (0, 0, .5, .56)), figs=[
   (A(43), None, 'Concept: the tower grows from a green base of shifting terraces activated by public programmes.'),
   (A(44), None, 'Facade, density and environmental diagrams.'),
   (A(45), None, 'Sustainability studies and tower section.'),
   (A(46), None, 'Environmental strategies and detail.')]),
 'echo-within': dict(cover=(V(60), (.06, .343, .74, .518)), figs=[
   (V(60), (.06, .343, .74, .518), 'Level preview and spatial game system. Aalto Media School, Design Virtual Worlds.')]),
 'seiglu': dict(cover=(A(42), (0, 0, 1, 1)), figs=[
   (A(40), None, 'Seiglu: Synergies of Turf House Resilience. Concept and interaction stages.'),
   (A(41), None, 'Eight scenes of the VR experience with player actions.'),
   (A(42), None, 'Point-cloud reconstruction of the turf house and church.')]),
 'soundscape-incubator': dict(cover=(A(35), (0, .12, 1, .62)), figs=[
   (A(31), None, 'Statement: anthrophony, geophony and biophony; hi-fi and lo-fi soundscapes.'),
   (A(32), None, 'Research on creativity and emotion; Self-Assessment Manikin and questionnaire design.'),
   (A(33), None, 'Questionnaire design regarding creativity.'),
   (A(34), None, 'Questionnaire results.'),
   (A(35), None, 'Eye-tracking heatmaps of nine testees.'),
   (A(36), None, 'User experience: nine testees in VR.'),
   (A(37), None, 'Conclusion.')]),
 'meta-ai-driven-builds': dict(cover=(A(38), (.15, .1, 1, .62)), figs=[
   (A(38), None, 'AI-driven builds from meta to macro to micro, 14th DigitalFUTURES summer workshop.'),
   (A(39), None, 'Generating diagrams, structural typologies and membrane-spray fabrication study.')]),
 'vreeg-memory-palace': dict(cover=(V(54), (.12, .35, .9, .98)), figs=[
   (V(54), (.1, .34, .92, .99), 'VREEG Memory Palace: Grasshopper room variations tested in VR with EEG.'),
   (V(55), None, 'Experiment design and analysis pipeline.')]),
 'gesture-detecting-gloves': dict(cover=(V(57), (.08, .31, .95, .98)), figs=[
   (V(57), (.08, .31, .95, .98), 'Resistive textile sensors, Arduino acquisition and real-time gesture display.')]),
 'compadre-and-logi-mat': dict(cover=(V(59), (.52, .08, .97, .62)), figs=[
   (V(59), None, 'Hackathon: Compadre (agentic AI companion for streamers) and Logi-Mat (adaptive workspace).')]),
 'li-river-echoes': dict(cover=(V(58), (.07, .3, .97, .66)), figs=[
   (V(58), (.07, .3, .97, .98), 'Zhuang visual patterns translated into rhythm notes, gesture cues and mixed-reality elements.')]),
 'designing-with-scarcity': dict(cover=(X('override_sequence.png'), None), figs=[
   (X('override_sequence.png'), None, 'Override sequence: who decides at each level of AR guidance.'),
   (X('architecture.png'), None, 'System architecture of the prototype.'),
   (X('ux_flow.png'), (0, 0, 1, .5), 'User flow, first half.')]),
 'dual-arm-robotic-bartender': dict(cover=(A(50), (.03, .34, .97, .84)), figs=[
   (A(50), None, 'An XLeRobot bartender that finds a cup, grasps it, pours and hands it over.'),
   (A(51), None, 'Demo sequence: ten steps, from greeting to handover.'),
   (A(52), None, 'Learned policy: left and right hand, side by side.'),
   (A(53), None, 'Hardware: gripper iteration and the interaction head.'),
   (A(54), None, 'Remote operation and the data pipeline.'),
   (A(55), None, 'The safety wrapper, trial analysis and hardware monitoring.')]),
}

def crop(src, box, width, out, q=78):
    im = Image.open(src).convert('RGB')
    w, h = im.size
    if box:
        l, t, r, b = box
        im = im.crop((int(l*w), int(t*h), int(r*w), int(b*h)))
    if im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    im.save(out, 'JPEG', quality=q, optimize=True, progressive=True)
    return im.size

manifest = {}
for slug, s in SPEC.items():
    d = os.path.join(OUT, slug); os.makedirs(d, exist_ok=True)
    cs = crop(s['cover'][0], s['cover'][1], 1000, os.path.join(d, 'cover.jpg'), 80)
    figs = []
    for i, (src, box, cap) in enumerate(s['figs'], 1):
        name = f'{i:02d}.jpg'
        size = crop(src, box, 1600, os.path.join(d, name))
        figs.append({'src': f'works/{slug}/{name}', 'caption': cap, 'w': size[0], 'h': size[1]})
    manifest[slug] = {'cover': f'works/{slug}/cover.jpg', 'images': figs}
json.dump(manifest, open(os.path.join(OUT, '_manifest.json'), 'w'), indent=1)
with open(os.path.join(OUT, '..', 'works-images.js'), 'w', encoding='utf-8') as f:
    f.write("'use strict';\n// Generated by scripts/prepare-work-images.py. Do not edit by hand.\nconst WorkImages = " + json.dumps(manifest, indent=1) + ";\n")
print('projects', len(manifest), 'figures', sum(len(m['images']) for m in manifest.values()))
