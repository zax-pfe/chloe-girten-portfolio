# Grille des pièces infinie (Lenis `infinite`) — mise de côté

**Statut :** implémentée le 3 décembre 2026, puis retirée le même jour. Des bugs d'animation sont
apparus dans Safari ; leur cause n'a pas été identifiée. Il faut les comprendre avant de
réimplémenter (voir « Points ouverts »).

**But :** la grille de `/pieces` défile sans fin, dans les deux sens, comme la grille de
`/drawings`, mais avec le scroll infini de Lenis plutôt qu'un modulo fait à la main
(`DrawingGrid`). Une dernière ligne incomplète est complétée avec les premières images.

---

## 1. Principe

Avec `infinite: true`, Lenis ramène le scroll dans `[0, limit]` avec un modulo :

```js
// lenis.mjs
get scroll() { return this.options.infinite ? modulo(this.animatedScroll, this.limit) : this.animatedScroll }
// limit = wrapper.scrollHeight - wrapper.clientHeight
```

Arrivé à `limit`, il repart à `0` (et inversement en remontant). Pour que ça ne se voie pas, ce
que la page montre à `scrollTop = limit` doit être identique à ce qu'elle montre à `scrollTop = 0`.

La page est donc construite ainsi :

```
┌──────────────────────────┐  0
│ un tour de la liste      │
│ (H de haut)              │
├──────────────────────────┤  H = limit
│ les premières lignes     │
│ recopiées, coupées à     │
│ 1 hauteur de panneau (c) │
└──────────────────────────┘  H + c = scrollHeight
```

`scrollHeight - clientHeight = (H + c) - c = H` : Lenis boucle exactement à chaque tour de liste.
Le dernier écran (`[H, H + c]`) est la copie du premier (`[0, c]`).

Ça fonctionne même si la liste est plus courte que le panneau (H < c) : la copie continue la
liste, donc tout `[s, s + c]` avec `s ∈ [0, H]` montre la bonne suite.

Le Lenis racine (`providers.jsx`, `infinite: false`) n'est pas concerné : c'est le Lenis du
`PageWrapper` qui fait défiler le panneau.

## 2. Ligne incomplète

La liste est répétée jusqu'à ce que sa dernière ligne soit pleine : 3 × n / pgcd(n, 3) cases.
Avec 7 pièces :

```
0 1 2 / 3 4 5 / 6 0 1 / 2 3 4 / 5 6 0 / 1 2 3 / 4 5 6 / (boucle) 0 1 2 …
```

La ligne incomplète `6 _ _` est complétée par `0 1`, et la suite continue dans l'ordre (`2 3 4`).
L'autre option serait de compléter seulement le trou (`6 0 1`) puis de repartir à `0 1 2` ; on
verrait alors `0 1` deux fois d'affilée à chaque tour. Le DOM est jusqu'à 3 fois plus grand
quand le nombre de pièces n'est pas un multiple de 3.

## 3. Code

### `PageWrapper.jsx`

```jsx
// `infinite`: the page loops (Lenis infinite), past its end it goes on from its top, and the
// other way round. Its last screen must show the same thing as its first (see PieceGallery).
// Its length, where Lenis takes it back, is then read live (naiveDimensions): it changes while
// the panel resizes (back from a piece page), and Lenis' own measure only follows 250ms later.
export default function PageWrapper({ children, infinite = false }) {
  return (
    <ReactLenis
      className={styles.pageWrapper}
      options={{ syncTouch: true, infinite, naiveDimensions: infinite }}
      data-lenis-prevent
      data-page-scroll
    >
      {children}
    </ReactLenis>
  );
}
```

Dans `app/(pages)/pieces/page.js` : `<PageWrapper infinite>`.

`naiveDimensions` : sans cette option, Lenis mesure `limit` avec un ResizeObserver *debouncé à
250ms*. Au retour d'une page de pièce, le panneau change de taille pendant 0,7 s, et Lenis garde
la limite de la taille étroite jusqu'à 250ms après la fin. Un coup de molette pendant ce temps
fait sauter le scroll (modulo sur une mauvaise limite). Avec `naiveDimensions`, la limite est
relue (`scrollHeight - clientHeight`) à chaque accès.

### `PieceGallery.jsx` — les cases

```js
// Items, by their slot: their place in the grid (see getSlots).
const SLOT_SELECTOR = "[data-slot]";
const slotSelector = (slot) => `[data-slot="${slot}"]`;

// Columns of the grid (see style.module.scss).
const COLS = 3;
// Rows of the end of the loop (see getSlots), enough to fill the panel: a row is 4/9 of the
// panel's width high (a third of it wide, at 3/4), 6 rows fill a panel up to 2.6 times higher
// than wide.
const LOOP_END_ROWS = 6;

const gcd = (a, b) => (b ? gcd(b, a % b) : a);

// Pieces of the grid, slot after slot. The grid loops (Lenis infinite, see PageWrapper): the list
// is repeated until its last row is full, completed with the first pieces and so on, so that the
// pieces always follow each other in the same order, every row full. `loopLength` slots make one
// turn of the loop. Then come its first rows again, the end of the loop: scrolled to the very
// end, the grid shows the same thing as at the top, where Lenis takes it back, unseen.
function getSlots(items) {
  if (!items.length) return { slots: [], loopLength: 0 };
  const loopLength = (items.length * COLS) / gcd(items.length, COLS);
  const slots = Array.from({ length: loopLength + LOOP_END_ROWS * COLS }, (_, slot) => items[slot % items.length]);
  return { slots, loopLength };
}
```

Rendu : le tour de liste en enfants directs de `.gallery`, puis la fin de boucle dans son propre
bloc.

```jsx
const renderItem = (piece, slot) => (
  <PieceGalleryItem
    key={slot}
    slot={slot} // → data-slot sur le motion.div
    id={piece.id}
    src={piece.url}
    noBgSrc={piece.urlNoBg}
    name={piece.title}
    // The list is read once: its copies (see getSlots) are left out.
    copy={slot >= items.length} // → aria-hidden sur le motion.div
    held={slot === heldSlot}
    onOpen={(element) => openPiece(piece, slot, element)}
    onPrefetch={() => router.prefetch(pieceHref(piece.slug))}
  />
);

return (
  <div className={styles.gallery} ref={galleryRef}>
    {slots.slice(0, loopLength).map(renderItem)}
    {/* End of the loop: its first rows again, cut a panel high (see getSlots). */}
    {loopLength > 0 && (
      <div className={styles.loopEnd}>
        {slots.slice(loopLength).map((piece, index) => renderItem(piece, loopLength + index))}
      </div>
    )}
  </div>
);
```

### `PieceGallery/style.module.scss`

```scss
.gallery {
  // …
  // Cuts the end of the loop (.loopEnd) at its own height: the page is one turn of the loop and
  // one panel high, Lenis loops it every turn (see PieceGallery).
  overflow: clip;

  // End of the loop: its first rows again, in a line of the grid of their own, a panel high
  // (100cqh, see PageWrapper). Cut by the gallery and not here: an image coming back into one
  // of its items (see PieceGallery) flies in from above it.
  .loopEnd {
    display: flex;
    flex: 0 0 100%;
    flex-wrap: wrap;
    // The rows from the top, at their own height, past its end too.
    align-content: flex-start;
    height: 100cqh;
  }
  // …
}
```

Il faut aussi **supprimer** la règle « dernière ligne sans bordure du bas »
(`&:nth-child(3n + 1):nth-last-child(-n + 3)…`) : la grille continue après la dernière ligne,
toutes les lignes gardent leur bordure.

Pourquoi `overflow: clip` est sur `.gallery` et pas sur `.loopEnd` : la boîte coupée commence
alors à 0 et non à H. Une image qui revient dans un item de la fin de boucle vole depuis le haut
du panneau ; coupée à H, elle aurait été invisible pendant une partie du trajet. `.gallery`
mesure exactement H + c (les rows du tour + la ligne `.loopEnd` de 100cqh), et ce qui dépasse de
`.loopEnd` est coupé sans allonger `scrollHeight`.

## 4. Transitions grille ↔ page de pièce

### 4.1 Une pièce apparaît plusieurs fois → retenir la case cliquée

Les copies partagent le même `data-flip-id` (`piece-<id>`). Ce n'est pas un problème pour Flip,
à qui on donne toujours explicitement l'élément cliqué (`targets: [visual, panel]`). En revanche,
le retour ne peut plus retrouver l'item par `querySelector('[data-flip-id=…]')` : il prendrait
la première copie. On retient donc la case cliquée.

`store.js` (remplace `gridScroll`) :

```js
// { scroll, slot }: where the grid was when a piece was opened, its scroll and the slot (place
// in the grid) of the item clicked, the grid showing a piece more than once. The grid is back
// there when the piece closes, and the image goes back into that item.
gridPosition: { scroll: 0, slot: null },
setGridPosition: (gridPosition) => set({ gridPosition }),
```

À l'ouverture :
`setGridPosition({ scroll: getPageScroll(gallery)?.scrollTop ?? 0, slot })`.

Au retour :

```js
// Slot a closed piece goes back into: the one it was opened from, if it still shows that piece,
// else (piece page reached another way) its first one. null when it isn't in the grid anymore.
function getReturnSlot(slots, id) {
  const { slot } = usePieceTransitionStore.getState().gridPosition;
  if (slots[slot]?.id === id) return slot;
  const first = slots.findIndex((item) => item.id === id);
  return first === -1 ? null : first;
}

const [returning] = useState(() => {
  const { returnState } = usePieceTransitionStore.getState();
  return returnState && { ...returnState, slot: getReturnSlot(slots, returnState.id) };
});
const [heldSlot, setHeldSlot] = useState(returning?.slot ?? null); // au lieu de heldId
```

Dans l'effet de retour : `if (returning.slot === null) return;`, puis
`item = gallery.querySelector(slotSelector(returning.slot))` et `visual = getVisual(item)`.
Les autres items du ripple sont `gallery.querySelectorAll(SLOT_SELECTOR)` : `gallery.children`
contiendrait le bloc `.loopEnd`.

### 4.2 Le ghost doit pouvoir cacher un item imbriqué

`createGhost(element, hiddenChild)` cache l'enfant *direct* cliqué dans la copie. Un item de la
fin de boucle est dans `.loopEnd`, donc on le retrouve par son chemin (`transition.js`) :

```js
// The element of `copy`, a clone of `element`, that copies `part` (inside `element`): found by
// its place, from child to child.
function copyOf(part, element, copy) {
  const path = [];
  for (let node = part; node !== element; node = node.parentElement) {
    path.unshift([...node.parentElement.children].indexOf(node));
  }
  return path.reduce((node, index) => node.children[index], copy);
}

// dans createGhost(element, hiddenPart) :
if (hiddenPart) copyOf(hiddenPart, element, ghost).style.visibility = "hidden";
```

Coût mesuré dans WebKit (16 pièces → 66 items) : la copie prend environ 10 ms au lieu de 5.
Elle est faite au clic, avant le changement de page, donc ça ne fait pas saccader l'animation.

### 4.3 Retour : le scroll coupé quand le panneau repart étroit

C'est le bug principal trouvé en test. Il **existe aussi dans le code actuel** (non infini),
vérifié après le retrait : avec 16 pièces à 1440×900, une pièce ouverte avec la grille scrollée à
2000 (sur 2623 maximum) revient avec un scroll de 985, et son item se retrouve sous le panneau,
hors de l'écran. Ça arrive dès que le scroll dépasse environ 985, ce que permet la grille étroite.

Au retour, `Flip.from` remet d'abord le panneau à la largeur de la page de pièce (4 colonnes au
lieu de 7). La grille fait la largeur du panneau et ses lignes sont en 3/4, donc elle devient
beaucoup plus courte. Si le scroll restauré est plus grand que ce que permet la grille étroite,
le navigateur le coupe. Résultat : l'image retourne vers un item hors de l'écran, et la grille
finit au mauvais endroit. Mesuré : scroll restauré 8363, coupé à 4682, item final à y = 4234.

Ce qui **ne marche pas** : faire suivre le scroll à la largeur du panneau dans `onUpdate`. Flip
mesure la position de départ de l'image *pendant* `Flip.from`, après avoir rétréci le panneau ;
changer le scroll ensuite décale l'image d'environ 200 px dès la première frame.

Ce qui **marche** : lire le scroll juste après `Flip.from` (c'est celui sur lequel Flip a mesuré
l'image), puis le tweener vers le scroll sauvegardé, avec la même durée et le même ease que le
panneau.

```js
// après le bloc qui restaure / centre le scroll :
const scroll = scroller?.scrollTop;

// dans la timeline, juste après timeline.add(Flip.from(…), 0) :
// The grid is as wide as the panel, which now starts at the piece page's width: the rows
// are smaller, the grid shorter, cut to its end if it was scrolled far. The image's way back
// starts from the scroll it has there: it scrolls back to where it was along with the panel,
// and the image lands in its item.
if (scroller) {
  timeline.fromTo(scroller, { scrollTop: scroller.scrollTop }, { scrollTop: scroll, duration, ease: PANEL_EASE }, 0);
}
```

Tout (largeur du panneau, hauteur des lignes, scroll, position de l'image dans son item) varie
alors linéairement avec la progression easée. Le trajet de l'image reste donc une ligne droite,
de sa place sur la page de pièce jusqu'à son item. Le scroll ne peut plus être coupé : il reste
entre la valeur coupée de départ et la valeur finale, toutes deux valides à leur instant.

Vérifié dans WebKit pour un item en haut, un item au milieu (scroll 4682 → 5913) et un item de la
fin de boucle (4682 → 8620) : l'image part exactement de (199, 21), la position de l'image sur la
page de pièce, et finit dans son item, entièrement visible.

## 5. Tests faits (Playwright WebKit, 1440×900, 16 pièces)

- Les captures à `scrollTop = 0` et à `scrollTop = limit` sont identiques au pixel près (hors
  label du curseur).
- `limit` (8663) est égal à la hauteur d'un tour (8663).
- La molette passe le raccord dans les deux sens (8570 → 23 en descendant, 102 → 8657 en
  remontant).
- Ouverture depuis un item de la fin de boucle : le ghost cache la bonne case, et l'image
  s'anime correctement vers la page de pièce.
- Fermeture : les trois cas du § 4.3.

Ces tests n'ont **pas** détecté les bugs que l'utilisateur a vus dans Safari.

## 6. Points ouverts avant de réimplémenter

- **Bugs Safari** : décrire ce qui se passe (quelle animation, à quel moment) et le reproduire.
  Pistes : le tween de `scrollTop` pendant le Flip (§ 4.3), `overflow: clip` sur la grille avec
  les couches de Safari, ou le scroll programmatique de Lenis (`setScroll` à chaque frame avec
  `infinite`).
- **`LOOP_END_ROWS = 6`** est une constante : elle couvre un panneau jusqu'à 2,6 fois plus haut
  que large. Pour un panneau plus haut, il faudrait la mesurer.
- **Arrondi** : `limit` est un entier (`scrollHeight`, `clientHeight`), la hauteur d'un tour ne
  l'est pas forcément. Au raccord, le décalage peut aller jusqu'à 1 px. Il valait 0 au moment
  des tests.
- **Clavier** (flèches, espace) : c'est le scroll natif, il ne boucle pas.
- **Accessibilité** : les copies sont en `aria-hidden`. Ce ne sont pas des éléments focusables.
