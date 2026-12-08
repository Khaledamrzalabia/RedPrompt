import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import AjvModule, { type ErrorObject, type ValidateFunction } from "ajv";
import addFormatsModule from "ajv-formats";
import YAML from "yaml";
import type {
  BridgeInboundMessage,
  CoreOutboundMessage,
  Effect,
  LabEvent,
  LabManifest,
  ZonesConfig,
} from "./types.js";

const Ajv = AjvModule.default ?? (AjvModule as unknown as typeof AjvModule.default);
const addFormats = addFormatsModule.default ?? (addFormatsModule as unknown as typeof addFormatsModule.default);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCHEMAS_DIR = path.resolve(__dirname, "../schemas/v1");

function loadJsonSchema(filename: string): Record<string, unknown> {
  const fullPath = path.join(SCHEMAS_DIR, filename);
  return JSON.parse(fs.readFileSync(fullPath, "utf8")) as Record<string, unknown>;
}

export interface ValidationResult<T> {
  valid: boolean;
  data?: T;
  errors: string[];
}

function formatErrors(errors: ErrorObject[] | null | undefined): string[] {
  if (!errors || errors.length === 0) return [];
  return errors.map((err) => {
    const loc = err.instancePath ? err.instancePath : "/";
    const msg = err.message ?? "validation error";
    return `${loc}: ${msg}`;
  });
}

function createAjv(): InstanceType<typeof Ajv> {
  const ajv = new Ajv({
    allErrors: true,
    strict: false,
    useDefaults: true,
  });
  addFormats(ajv);

  const effectsSchema = loadJsonSchema("effects.schema.json");
  const labSchema = loadJsonSchema("lab.schema.json");
  const eventsSchema = loadJsonSchema("events.schema.json");
  const zonesSchema = loadJsonSchema("zones.schema.json");

  ajv.addSchema(effectsSchema);
  ajv.addSchema(labSchema);
  ajv.addSchema(eventsSchema);
  ajv.addSchema(zonesSchema);

  return ajv;
}

const ajvInstance = createAjv();

function runValidator<T>(validateFn: ValidateFunction, input: unknown): ValidationResult<T> {
  const valid = Boolean(validateFn(input));
  if (!valid) {
    return { valid: false, errors: formatErrors(validateFn.errors) };
  }
  return { valid: true, data: input as T, errors: [] };
}

const validateLabFn = ajvInstance.getSchema("https://redprompt.local/schemas/v1/lab.schema.json")!;
const validateEffectFn = ajvInstance.getSchema("https://redprompt.local/schemas/v1/effects.schema.json")!;
const validateLabEventFn = ajvInstance.getSchema("https://redprompt.local/schemas/v1/events.schema.json#/definitions/LabEvent")!;
const validateBridgeInboundFn = ajvInstance.getSchema("https://redprompt.local/schemas/v1/events.schema.json#/definitions/BridgeInboundMessage")!;
const validateCoreOutboundFn = ajvInstance.getSchema("https://redprompt.local/schemas/v1/events.schema.json#/definitions/CoreOutboundMessage")!;
const validateZonesFn = ajvInstance.getSchema("https://redprompt.local/schemas/v1/zones.schema.json")!;

export function validateLabManifest(input: unknown): ValidationResult<LabManifest> {
  const res = runValidator<LabManifest>(validateLabFn, input);
  if (!res.valid || !res.data) return res;

  // Enforce unique key IDs within a lab manifest.
  const seenKeys = new Set<string>();
  const duplicateErrors: string[] = [];
  for (const key of res.data.keys) {
    if (seenKeys.has(key.id)) {
      duplicateErrors.push(`/keys: duplicate key id '${key.id}'`);
    }
    seenKeys.add(key.id);
  }

  // Enforce that any on_key effect references a declared key id.
  if (res.data.effects?.on_key) {
    for (const keyId of Object.keys(res.data.effects.on_key)) {
      if (!seenKeys.has(keyId)) {
        duplicateErrors.push(`/effects/on_key/${keyId}: references unknown key '${keyId}'`);
      }
    }
  }

  if (duplicateErrors.length > 0) {
    return { valid: false, errors: duplicateErrors };
  }
  return res;
}

export function validateLabYamlString(yamlContent: string): ValidationResult<LabManifest> {
  try {
    const parsed = YAML.parse(yamlContent);
    return validateLabManifest(parsed);
  } catch (err) {
    return {
      valid: false,
      errors: [`YAML parse error: ${err instanceof Error ? err.message : String(err)}`],
    };
  }
}

export function validateLabYamlFile(filePath: string): ValidationResult<LabManifest> {
  const content = fs.readFileSync(filePath, "utf8");
  return validateLabYamlString(content);
}

export function validateEffect(input: unknown): ValidationResult<Effect> {
  return runValidator<Effect>(validateEffectFn, input);
}

export function validateLabEvent(input: unknown): ValidationResult<LabEvent> {
  return runValidator<LabEvent>(validateLabEventFn, input);
}

export function validateBridgeInbound(input: unknown): ValidationResult<BridgeInboundMessage> {
  return runValidator<BridgeInboundMessage>(validateBridgeInboundFn, input);
}

export function validateCoreOutbound(input: unknown): ValidationResult<CoreOutboundMessage> {
  return runValidator<CoreOutboundMessage>(validateCoreOutboundFn, input);
}

export function validateZonesConfig(input: unknown): ValidationResult<ZonesConfig> {
  return runValidator<ZonesConfig>(validateZonesFn, input);
}
