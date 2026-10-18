from __future__ import annotations

from typing import Optional

# Matches frontend compoundIndex: soft=0, medium=1, hard=2, intermediate=3, wet=4


# Tyre index for frame
def tyre_index_for_frame(compound: Optional[str]) -> int:
    if not compound:
        return -1

    normalized = str(compound).strip().lower()
    if not normalized or normalized in ("nan", "none", "unknown"):
        return -1

    if "inter" in normalized:
        return 3
    if "wet" in normalized:
        return 4
    if "hard" in normalized or normalized in ("c1", "c2"):
        return 2
    if "medium" in normalized or normalized == "c3":
        return 1
    if "soft" in normalized or normalized in ("c4", "c5"):
        return 0

    return -1