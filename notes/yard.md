# Freight Yard (T-558): how it is built

The brief, and what the owner wants of it: `plan-T-558.md`. The rules it is checked against: `levels.md`. This file: where things are and why. x west is negative, v metres from the south wall.

## The place (99 x 99 m)
All outer walls and all buildings are 6.8 m high; every roof is a floor (deck) at 6.8. Nothing between 3.65 (a jump and a grab) and 6.8 may be stood on from which a roof could be climbed: that
height is the lock which the hook opens. Over the outer walls stands a glass noise barrier (6.8 to 11 m): the hook slips off glass, so nobody leaves the map, and one can see why.

| place | where (x, v) | its own idea |
|---|---|---|
| Gatehouse | −11..11, 0..22 | start; the main gate (`exit`) right beside the way in; the big door frames the goal under the crane |
| Loading Apron | −49.5..−11, 0..33 (open) | the high door over it: balcony at 6.8 on the south edge of the warehouse |
| Warehouse | −49.5..−22, 33..77 | rows of shelves, a gallery at 3.4 all round, two stairs |
| Substation | −49.5..−22, 77..99 | the four levers, in peace; stairs down into the tunnel |
| North Lane | −22..−11, 66..99 (open) | narrow; the crew that is called comes from here, through the gap in `v 66` |
| Yard | −22..22, 22..66 (open) | the crane over it, the goal stack in the middle |
| Sidings | 11..49.5, 0..55 minus the yard (open) | wagons on two tracks, long straight runs |
| Depot | 22..49.5, 55..99 | the loader, a pit under the rails |
| Store | 38.5..49.5, 88..99, inside the depot | the chest with two hooks |
| Tunnel | −3.4: substation, under the lane and the stair hall, under the yard, up in the sidings | gas |
| Roofs and Crane Rails | 6.8 | warehouse, substation, gatehouse, stair hall; the rails along x = ±22 |
| Control Room | −11..11, 66..77 at 6.8, over the stair hall | glass all round, desk of the crane, second set of levers |

Doors: `exit` main gate (end). `apron` and `depot` hang on the line Gates. Bolted from one side, opened by hand and open for good: `bolt-sidings` (sidings → gatehouse),
`bolt-stairs` (stair hall → yard, from inside), `bolt-depot` (depot → yard, from inside). `shed`: the walking crane stands behind it from the start.

## Lines
`flood`, `gates`, `vent`, `crane`, in the colours white, amber, green, blue; two at a time: the third one throws out the one that has been on longest. Start: flood, vent.

## Containers
Slots of the crane: `s1`, `s2` on top of the goal; `lane` shuts the gap to the North Lane (no reinforcements), `mid` cover against the sniper, `east` shuts the opening to the sidings (no loader). Every move can be taken back.
