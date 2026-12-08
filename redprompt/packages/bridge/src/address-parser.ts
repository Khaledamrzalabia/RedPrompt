export interface AddressBook {
  engine: string;
  moneyAddr: number;
  pedPtrAddr: number;
  healthOffset: number;
  posOffsets: { x: number; y: number; z: number };
  cheatString?: { addr: number; length: number };
  frontend?: { gameState: number; shutDownRequested: number; gameNotLoaded: number; stateFrontend: number; statePlaying: number };
  cheats: {
    clearWanted: string;
    raiseWanted: string;
    weapons: Record<string, string>;
    vehicles: Record<string, string>;
  };
}

export interface RawAddressJson {
  engine: string;
  addresses: {
    money: { address: string };
    pedPtr: { address: string };
    health: { offset: string };
    position: { offsets: { x: string; y: string; z: string } };
    cheatString?: { address: string; length: number };
    frontend?: { gameState: string; shutDownRequested: string; gameNotLoaded: string; stateFrontend: number; statePlaying: number };
  };
  cheats: {
    clearWanted: string;
    raiseWanted: string;
    weapons: Record<string, string>;
    vehicles: Record<string, string>;
  };
}

export function parseHex(hex: string): number {
  return Number.parseInt(hex, 16);
}

export function parseAddressBook(raw: RawAddressJson): AddressBook {
  return {
    engine: raw.engine,
    moneyAddr: parseHex(raw.addresses.money.address),
    pedPtrAddr: parseHex(raw.addresses.pedPtr.address),
    healthOffset: parseHex(raw.addresses.health.offset),
    posOffsets: {
      x: parseHex(raw.addresses.position.offsets.x),
      y: parseHex(raw.addresses.position.offsets.y),
      z: parseHex(raw.addresses.position.offsets.z),
    },
    cheatString: raw.addresses.cheatString
      ? { addr: parseHex(raw.addresses.cheatString.address), length: raw.addresses.cheatString.length }
      : undefined,
    frontend: raw.addresses.frontend
      ? {
          gameState: parseHex(raw.addresses.frontend.gameState),
          shutDownRequested: parseHex(raw.addresses.frontend.shutDownRequested),
          gameNotLoaded: parseHex(raw.addresses.frontend.gameNotLoaded),
          stateFrontend: raw.addresses.frontend.stateFrontend,
          statePlaying: raw.addresses.frontend.statePlaying,
        }
      : undefined,
    cheats: raw.cheats,
  };
}
