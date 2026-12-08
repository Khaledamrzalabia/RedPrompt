#!/usr/bin/env python3
"""
RedPrompt save-kit: read / inspect / patch a GTA Vice City (reVC) save (GTAVCsf*.b).
Format derived from reVC source (miami branch), save/GenericGameStorage.cpp.
Pure data parsing: no code from the save is ever executed.
"""
import struct, sys, json

# --- simplevars offsets (from file start). wchar=2B, SYSTEMTIME=16B, all fields 4-aligned ---
OFF_SAVENAME   = 0     # wchar[24] = 48 bytes (UTF-16LE), the last-mission label
OFF_SAVETIME   = 48    # SYSTEMTIME = 16 bytes
OFF_SIZECONST  = 64    # int32 SIZE_OF_ONE_GAME_IN_BYTES
OFF_CURRLEVEL  = 68    # int32  (0=generic,1=BEACH,2=MAINLAND)
OFF_POS_X      = 72    # float  camera/player x
OFF_POS_Y      = 76    # float  y
OFF_POS_Z      = 80    # float  z
SIZE_SIMPLEVARS = 0xE4 # 228 bytes
LEVELS = {0: "GENERIC", 1: "BEACH", 2: "MAINLAND"}

# Blocks written after the (simplevars + nested scripts) first chunk, in order:
BLOCK_NAMES = ["PedPool","Garages","GameLogic","VehiclePool","ObjectPool","Paths","Cranes",
    "Pickups","PhoneInfo","Restarts","RadarBlips","Zones","Gangs","CarGenerators","Particles",
    "AudioScript","ScriptPaths","PlayerInfo","Stats","SetPieces","Streaming","PedType"]

def _u32(b, o): return struct.unpack_from("<I", b, o)[0]
def _i32(b, o): return struct.unpack_from("<i", b, o)[0]
def _f32(b, o): return struct.unpack_from("<f", b, o)[0]

def checksum(data: bytes) -> int:
    # sum of every byte except the trailing 4-byte checksum, modulo 2^32
    return sum(data[:-4]) & 0xFFFFFFFF

class VCSave:
    def __init__(self, data: bytes):
        self.data = bytearray(data)

    @classmethod
    def load(cls, path):
        with open(path, "rb") as f:
            return cls(f.read())

    # ---- read ----
    @property
    def save_name(self):
        raw = bytes(self.data[OFF_SAVENAME:OFF_SAVENAME+48])
        return raw.decode("utf-16-le", "replace").split("\x00")[0]
    @property
    def curr_level(self): return _i32(self.data, OFF_CURRLEVEL)
    @property
    def position(self): return (_f32(self.data, OFF_POS_X), _f32(self.data, OFF_POS_Y), _f32(self.data, OFF_POS_Z))

    def walk_blocks(self):
        """Yield (name, file_offset_of_data, size). First chunk = simplevars+scripts."""
        scripts_size = _u32(self.data, SIZE_SIMPLEVARS)        # 4-byte size prefix of nested scripts
        pos = SIZE_SIMPLEVARS + 4 + ((scripts_size + 3) & ~3)  # past simplevars+scripts
        yield ("SimpleVars+Scripts", 0, pos)
        for name in BLOCK_NAMES:
            if pos + 4 > len(self.data) - 4: break
            size = _u32(self.data, pos); pos += 4
            yield (name, pos, size)
            pos += (size + 3) & ~3

    def player_info_offset(self):
        for name, off, size in self.walk_blocks():
            if name == "PlayerInfo": return off
        return None
    @property
    def money(self):
        off = self.player_info_offset()
        return _i32(self.data, off) if off is not None else None

    def verify(self):
        stored = _u32(self.data, len(self.data) - 4)
        return stored, checksum(self.data), stored == checksum(self.data)

    # ---- write ----
    def set_curr_level(self, lvl): struct.pack_into("<i", self.data, OFF_CURRLEVEL, lvl)
    def set_position(self, x, y, z):
        struct.pack_into("<f", self.data, OFF_POS_X, x); struct.pack_into("<f", self.data, OFF_POS_Y, y); struct.pack_into("<f", self.data, OFF_POS_Z, z)
    def set_money(self, amount):
        off = self.player_info_offset()
        if off is None: raise ValueError("PlayerInfo block not found")
        struct.pack_into("<i", self.data, off, amount)
    def reseal(self):
        struct.pack_into("<I", self.data, len(self.data) - 4, checksum(self.data))
    def save(self, path):
        self.reseal()
        with open(path, "wb") as f: f.write(self.data)

    def summary(self):
        stored, calc, ok = self.verify()
        return {
            "bytes": len(self.data),
            "save_name": self.save_name,
            "curr_level": f"{self.curr_level} ({LEVELS.get(self.curr_level,'?')})",
            "position": [round(v,1) for v in self.position],
            "money": self.money,
            "checksum_stored": stored, "checksum_calc": calc, "checksum_ok": ok,
            "blocks": [{"name": n, "offset": o, "size": s} for n, o, s in self.walk_blocks()],
        }

if __name__ == "__main__":
    s = VCSave.load(sys.argv[1])
    print(json.dumps(s.summary(), indent=2, ensure_ascii=False))
