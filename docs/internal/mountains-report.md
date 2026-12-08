# Mountains: match report

Built by `scripts/mountains/build-mountains.ts` into `config/mountains.json`. Phase 3a of the cleanup plan (`docs/internal/roadmap.md`): nothing on the site reads the file yet.

**192 mountains.** 148 list peaks and 90 weather places. 28 places are the same summit as a list peak; 44 summit places are on no list; 18 places are bases (towns, notches, parks) and are not mountains. 176 of 192 mountains have a Peak Finder label.

## Rules
- A summit place and a list peak are one mountain when they are within 800 m, or within 2.5 km and share a name word ("Mount", "Mountain" and "Peak" are ignored).
- When they match, the peak list's name, point and elevation win (they are the vetted summit values). The place keeps its id, so weather links do not change.
- A mountain's Peak Finder label is the nearest one sharing a name word within 1.5 km, else the nearest of any name within 300 m.

## Places that are also list peaks

| Place | List peak | Apart | Place elevation | List elevation |
| --- | --- | ---: | ---: | ---: |
| Mount Marcy | Mount Marcy (adk46) | 9 m | 5,344 ft | 5,344 ft |
| Whiteface Mountain | Whiteface Mountain (adk46) | 15 m | 4,867 ft | 4,865 ft |
| Dix Mountain | Dix Mountain (adk46) | 25 m | 4,857 ft | 4,823 ft |
| Algonquin Peak | Algonquin Peak (adk46) | 14 m | 5,114 ft | 5,115 ft |
| Mount Colden | Mount Colden (adk46) | 15 m | 4,715 ft | 4,715 ft |
| Mount Colvin | Mount Colvin (adk46) | 25 m | 4,080 ft | 4,035 ft |
| Giant Mountain | Giant Mountain (adk46) | 17 m | 4,627 ft | 4,626 ft |
| Santanoni Peak | Santanoni Peak (adk46) | 21 m | 4,607 ft | 4,606 ft |
| Cascade Mountain | Cascade Mountain (adk46) | 18 m | 4,098 ft | 4,098 ft |
| Slide Mountain | Slide Mountain (cat3500) | 106 m | 4,180 ft | 4,180 ft |
| Hunter Mountain | Hunter Mountain (cat3500) | 14 m | 4,040 ft | 4,030 ft |
| Peekamoose Mountain | Peekamoose Mountain (cat3500) | 1530 m, by name | 3,843 ft | 3,819 ft |
| Balsam Lake Mountain | Balsam Lake Mountain (cat3500) | 80 m | 3,730 ft | 3,729 ft |
| Panther Mountain | Panther Mountain (cat3500) | 70 m | 3,720 ft | 3,724 ft |
| Windham High Peak | Windham High Peak (cat3500) | 455 m | 3,524 ft | 3,525 ft |
| Mount Mansfield | Mount Mansfield (vt4000) | 24 m | 4,393 ft | 4,393 ft |
| Camel's Hump | Camel's Hump (vt4000) | 14 m | 4,083 ft | 4,083 ft |
| Mount Ellen | Mount Ellen (vt4000) | 84 m | 4,083 ft | 4,083 ft |
| Killington Peak | Killington Peak (vt4000) | 20 m | 4,235 ft | 4,235 ft |
| Mount Washington | Mount Washington (nh48) | 12 m | 6,288 ft | 6,288 ft |
| Mount Adams | Mount Adams (nh48) | 18 m | 5,799 ft | 5,774 ft |
| Mount Lafayette | Mount Lafayette (nh48) | 15 m | 5,249 ft | 5,249 ft |
| Mount Moosilauke | Mount Moosilauke (nh48) | 2 m | 4,802 ft | 4,802 ft |
| Mount Osceola | Mount Osceola (nh48) | 26 m | 4,340 ft | 4,340 ft |
| Cannon Mountain | Cannon Mountain (nh48) | 35 m | 4,080 ft | 4,100 ft |
| Katahdin | Katahdin, Baxter Peak (me4000) | 11 m | 5,268 ft | 5,268 ft |
| Sugarloaf Mountain | Sugarloaf Mountain (ME) (me4000) | 33 m | 4,237 ft | 4,250 ft |
| Bigelow Mountain | Bigelow Mountain, West Peak (me4000) | 277 m | 4,150 ft | 4,145 ft |

## Elevations that disagree by 20 ft or more

The mountain uses the list elevation. The place catalog still shows its own number on weather pages.

- Dix Mountain: place 4,857 ft, list 4,823 ft (+34 ft)
- Mount Colvin: place 4,080 ft, list 4,035 ft (+45 ft)
- Peekamoose Mountain: place 3,843 ft, list 3,819 ft (+24 ft)
- Mount Adams: place 5,799 ft, list 5,774 ft (+25 ft)
- Cannon Mountain: place 4,080 ft, list 4,100 ft (-20 ft)

## Place pins more than 300 m from the summit

- Peekamoose Mountain: 1530 m from the list summit point.
- Windham High Peak: 455 m from the list summit point.

## Summit places on no list

White Cap Mountain (ME), Deboullie Mountain (ME), Mars Hill Mountain (ME), Cadillac Mountain (ME), Baldface Mountain (NH), Mount Monadnock (NH), North Pack Monadnock (NH), Snowy Mountain (NY), Lyon Mountain (NY), McKenzie Mountain (NY), Blue Mountain (NY), Pillsbury Mountain (NY), Gore Mountain (NY), Blue Ridge Mountain (NY), Fishing Brook Range (NY), Vanderwhacker Mountain (NY), Ampersand Mountain (NY), Debar Mountain (NY), Crane Mountain (NY), Overlook Mountain (NY), Red Hill (NY), Mount Van Hoevenberg (NY), St. Regis Mountain (NY), Mount Tremper (NY), Hadley Mountain (NY), Black Mountain (NY), Mount Arab (NY), Pharaoh Mountain (NY), Prospect Mountain (NY), Stratton Mountain (VT), Jay Peak (VT), Mount Equinox (VT), Bread Loaf Mountain (VT), Dorset Mountain (VT), Haystack Mountain (VT), Signal Mountain (VT), Belvidere Mountain (VT), Ludlow Mountain (VT), Mount Worcester (VT), Burke Mountain (VT), Bromley Mountain (VT), Monadnock Mountain (VT), Mount Ascutney (VT), Bald Mountain (VT).

## Bases (not mountains)

Keene Valley, Tannersville, Gunks Ridge, Thacher State Park, Jay Village, Smugglers Notch, Stowe, Bolton / Waterbury, Manchester, Pinkham Notch, Crawford Notch, Kancamagus Pass, Franconia Notch, Rumney Crags, Katahdin Woods and Waters, Millinocket, Rangeley, Bar Harbor.

## List peaks with no weather place

- **adk46** (37): Mount Haystack, Mount Skylight, Iroquois Peak, Basin Mountain, Gray Peak, Gothics, Mount Redfield, Nippletop, Wright Peak, Saddleback Mountain (NY), Panther Peak, Armstrong Mountain, Table Top Mountain, Hough Peak, Rocky Peak Ridge, Macomb Mountain, Mount Marshall, Allen Mountain, Seward Mountain, Esther Mountain, Upper Wolfjaw Mountain, Big Slide Mountain, Lower Wolfjaw Mountain, Phelps Mountain, Sawteeth, Street Mountain, Donaldson Mountain, Seymour Mountain, Carson Peak (South Dix), Porter Mountain, Mount Emmons, Grace Peak (East Dix), Dial Mountain, Blake Peak, Cliff Mountain, Nye Mountain, Couchsachraga Peak
- **cat3500** (29): Black Dome, Thomas Cole Mountain, Blackhead Mountain, West Kill Mountain, Graham Mountain, Doubletop Mountain, Cornell Mountain, Plateau Mountain, Table Mountain, Sugarloaf Mountain (NY), Wittenberg Mountain, Southwest Hunter Mountain, Lone Mountain, Big Indian Mountain, Friday Mountain, Rusk Mountain, Kaaterskill High Peak, Twin Mountain, Fir Mountain, Balsam Cap, Balsam Mountain, North Dome, Bearpen Mountain, Eagle Mountain, Indian Head Mountain, Mount Sherrill, Vly Mountain, Halcott Mountain, Rocky Mountain
- **nh48** (42): Mount Jefferson, Mount Monroe, Mount Madison, Mount Lincoln, South Twin, Carter Dome, Mount Eisenhower (Mount Pleasant), North Twin, Mount Carrigain, Mount Bond, Middle Carter, West Bond, Mount Garfield, Mount Liberty, South Carter, Wildcat Mountain, Mount Hancock, South Kinsman, Mount Field, Mount Flume, South Hancock, Mount Pierce (Mount Clinton), North Kinsman, Mount Willey, Bondcliff, Zealand Mountain, North Tripyramid, Mount Cabot, East Osceola, Middle Tripyramid, Wildcat D, Mount Hale, Mount Jackson, Mount Tom, Mount Moriah, Mount Passaconaway, Owl's Head, Galehead Mountain, Mount Whiteface, Mount Waumbek, Mount Isolation, Mount Tecumseh
- **vt4000** (1): Mount Abraham (VT)
- **me4000** (11): Katahdin, Hamlin Peak, Crocker Mountain, Old Speck Mountain, North Brother, Saddleback Mountain (ME), Bigelow Mountain, Avery Peak, Mount Abraham (ME), South Crocker Mountain, Saddleback Horn, Mount Redington, Spaulding Mountain

## List points that look off (25)

Peak Finder has a label with the same name more than 150 m from the list point. Route uploads suggest a summit only within 50 m of the list point and count one within 152 m (`src/lib/challenges.ts`), so these peaks may never be picked up from a GPS track. Worth checking the coordinates in `config/challenges`.

- Plateau Mountain (NY): "Plateau Mountain" is 1462 m away
- Mount Jackson (NH): "Mount Jackson" is 1428 m away
- Bearpen Mountain (NY): "Bearpen Mountain" is 1346 m away
- Vly Mountain (NY): "Vly Mountain" is 899 m away
- Rusk Mountain (NY): "Rusk Mountain" is 898 m away
- West Kill Mountain (NY): "West Kill Mountain" is 837 m away
- Balsam Mountain (NY): "Balsam Mountain" is 714 m away
- Southwest Hunter Mountain (NY): "Southwest Hunter Mountain" is 704 m away
- Spaulding Mountain (ME): "Spaulding Mountain" is 637 m away
- Doubletop Mountain (NY): "Doubletop Mountain" is 596 m away
- Kaaterskill High Peak (NY): "Kaaterskill High Peak" is 495 m away
- Katahdin, Hamlin Peak (ME): "Hamlin Peak" is 479 m away
- Halcott Mountain (NY): "Halcott Mountain" is 468 m away
- Mount Abraham (ME): "Mount Abraham" is 457 m away
- Windham High Peak (NY): "Windham High Peak" is 440 m away
- Black Dome (NY): "Black Dome" is 434 m away
- Thomas Cole Mountain (NY): "Thomas Cole Mountain" is 419 m away
- Mount Willey (NH): "Mount Willey" is 346 m away
- Cornell Mountain (NY): "Cornell Mountain" is 315 m away
- Mount Whiteface (NH): "Mount Whiteface" is 313 m away
- Bigelow Mountain, West Peak (ME): "West Peak" is 276 m away
- Blackhead Mountain (NY): "Blackhead" is 240 m away
- Saddleback Horn (ME): "The Horn" is 219 m away
- South Crocker Mountain (ME): "South Crocker Mountain" is 213 m away
- Mount Tecumseh (NH): "Mount Tecumseh" is 151 m away

## No Peak Finder label (16)

Nothing with the same name within 1.5 km and nothing at all within 300 m.

- North Brother (ME): nearest label "South Brother", 907 m
- Bigelow Mountain, Avery Peak (ME): nearest label "Avery Peak", 1504 m
- Table Mountain (NY): nearest label "Cornell Mountain", 1236 m
- Peekamoose Mountain (NY): nearest label "Table Mountain", 1133 m
- Sugarloaf Mountain (NY): nearest label "Plateau Mountain", 1046 m
- Lone Mountain (NY): nearest label "Slide Mountain", 856 m
- Big Indian Mountain (NY): nearest label "Balsam Mountain", 2675 m
- Friday Mountain (NY): nearest label "Slide Mountain", 2023 m
- Fir Mountain (NY): nearest label "Panther Mountain", 3815 m
- Balsam Cap (NY): nearest label "Tsuga Top", 732 m
- North Dome (NY): nearest label "Evergreen Mountain", 1722 m
- Eagle Mountain (NY): nearest label "Fleischmann Mountain", 2345 m
- Indian Head Mountain (NY): nearest label "Twin Mountain", 420 m
- Mount Sherrill (NY): nearest label "Balsam Mountain", 4472 m
- Rocky Mountain (NY): nearest label "Lone Mountain", 1005 m
- Fishing Brook Range (NY): nearest label "Tongue Mountain", 2163 m

## Peak Finder uses another name

- Owl's Head (NH): "Owls Head", 38 m
- Baldface Mountain (NH): "North Baldface", 19 m
- Twin Mountain (NY): "Plateau Mountain", 178 m
- St. Regis Mountain (NY): "Saint Regis Mountain", 0 m
- Camel's Hump (VT): "Camels Hump", 24 m
