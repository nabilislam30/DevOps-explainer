"""Writes cues1.js and cues2.js: one timing sheet per trailer, shared by the page and the score."""
import json, os

D = {'s': 1.0, 'e': 2.0, 'f': 3.0, 'x': 2.5}   # season card, episode, featured episode, finale episode
HERO = {5: 3.5}                                 # the heartbeat monitor gets a little longer


def build(part):
    T = {'part': part}
    if part == 1:
        T.update(scale=0.0, massive=3.6, split=7.4, two=8.8, p1=10.2)
        m0 = 13.4
        plan = [('s', 0), ('e', 1), ('f', 2), ('e', 3), ('e', 4), ('s', 1), ('f', 5), ('e', 6), ('e', 7), ('e', 8),
                ('s', 2), ('e', 9), ('f', 10), ('e', 11), ('x', 12)]
    else:
        T.update(cold=0.0, nobody=4.6, recap=7.8, p2=10.6)
        m0 = 13.8
        plan = [('s', 3), ('e', 13), ('e', 14), ('e', 15), ('e', 16), ('s', 4), ('f', 17), ('f', 18), ('e', 19), ('e', 20),
                ('s', 5), ('e', 21), ('e', 22), ('f', 23), ('x', 24)]
    t = m0
    cards = []
    for k, i in plan:
        d = HERO.get(i, D[k]) if k != 's' else D[k]
        cards.append([k, i, round(t, 3), d])
        t += d
    T['M0'] = m0
    T['M1'] = round(t, 3)
    T['cards'] = cards
    a = T['M1']
    T['asm'] = a
    T['lock'] = round(a + 1.3, 3)
    if part == 1:
        T['cliff'] = round(a + 4.2, 3)
        T['glitch'] = round(T['cliff'] + 1.6, 3)
        T['black1'] = round(T['cliff'] + 3.1, 3)
        T['logo'] = round(T['black1'] + .5, 3)
    else:
        T['sus'] = round(a + 4.2, 3)
        T['killer'] = round(T['sus'] + 2.0, 3)
        T['black'] = round(T['sus'] + 3.8, 3)
        T['logo'] = round(T['black'] + .5, 3)
    T['soon'] = round(T['logo'] + 5.0, 3)
    T['follow'] = round(T['soon'] + 4.6, 3)
    T['click'] = round(T['follow'] + 2.8, 3)
    T['end'] = round(T['follow'] + 5.8, 3)
    T.update(susLead=.3, susStep=.24)
    here = os.path.dirname(os.path.abspath(__file__))
    with open(os.path.join(here, f'cues{part}.js'), 'w') as f:
        f.write('window.T = ' + json.dumps(T) + ';\n')
    print(part, 'montage', m0, '->', T['M1'], 'end', T['end'])


build(1)
build(2)
