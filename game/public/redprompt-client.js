(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __commonJS = (cb, mod) => function __require() {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/codegen/code.js
  var require_code = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/codegen/code.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.regexpCode = exports.getEsmExportName = exports.getProperty = exports.safeStringify = exports.stringify = exports.strConcat = exports.addCodeArg = exports.str = exports._ = exports.nil = exports._Code = exports.Name = exports.IDENTIFIER = exports._CodeOrName = void 0;
      var _CodeOrName = class {
      };
      exports._CodeOrName = _CodeOrName;
      exports.IDENTIFIER = /^[a-z$_][a-z$_0-9]*$/i;
      var Name = class extends _CodeOrName {
        constructor(s) {
          super();
          if (!exports.IDENTIFIER.test(s))
            throw new Error("CodeGen: name must be a valid identifier");
          this.str = s;
        }
        toString() {
          return this.str;
        }
        emptyStr() {
          return false;
        }
        get names() {
          return { [this.str]: 1 };
        }
      };
      exports.Name = Name;
      var _Code = class extends _CodeOrName {
        constructor(code) {
          super();
          this._items = typeof code === "string" ? [code] : code;
        }
        toString() {
          return this.str;
        }
        emptyStr() {
          if (this._items.length > 1)
            return false;
          const item = this._items[0];
          return item === "" || item === '""';
        }
        get str() {
          var _a;
          return (_a = this._str) !== null && _a !== void 0 ? _a : this._str = this._items.reduce((s, c) => `${s}${c}`, "");
        }
        get names() {
          var _a;
          return (_a = this._names) !== null && _a !== void 0 ? _a : this._names = this._items.reduce((names, c) => {
            if (c instanceof Name)
              names[c.str] = (names[c.str] || 0) + 1;
            return names;
          }, {});
        }
      };
      exports._Code = _Code;
      exports.nil = new _Code("");
      function _(strs, ...args) {
        const code = [strs[0]];
        let i = 0;
        while (i < args.length) {
          addCodeArg(code, args[i]);
          code.push(strs[++i]);
        }
        return new _Code(code);
      }
      exports._ = _;
      var plus = new _Code("+");
      function str(strs, ...args) {
        const expr = [safeStringify(strs[0])];
        let i = 0;
        while (i < args.length) {
          expr.push(plus);
          addCodeArg(expr, args[i]);
          expr.push(plus, safeStringify(strs[++i]));
        }
        optimize(expr);
        return new _Code(expr);
      }
      exports.str = str;
      function addCodeArg(code, arg) {
        if (arg instanceof _Code)
          code.push(...arg._items);
        else if (arg instanceof Name)
          code.push(arg);
        else
          code.push(interpolate(arg));
      }
      exports.addCodeArg = addCodeArg;
      function optimize(expr) {
        let i = 1;
        while (i < expr.length - 1) {
          if (expr[i] === plus) {
            const res = mergeExprItems(expr[i - 1], expr[i + 1]);
            if (res !== void 0) {
              expr.splice(i - 1, 3, res);
              continue;
            }
            expr[i++] = "+";
          }
          i++;
        }
      }
      function mergeExprItems(a, b) {
        if (b === '""')
          return a;
        if (a === '""')
          return b;
        if (typeof a == "string") {
          if (b instanceof Name || a[a.length - 1] !== '"')
            return;
          if (typeof b != "string")
            return `${a.slice(0, -1)}${b}"`;
          if (b[0] === '"')
            return a.slice(0, -1) + b.slice(1);
          return;
        }
        if (typeof b == "string" && b[0] === '"' && !(a instanceof Name))
          return `"${a}${b.slice(1)}`;
        return;
      }
      function strConcat(c1, c2) {
        return c2.emptyStr() ? c1 : c1.emptyStr() ? c2 : str`${c1}${c2}`;
      }
      exports.strConcat = strConcat;
      function interpolate(x) {
        return typeof x == "number" || typeof x == "boolean" || x === null ? x : safeStringify(Array.isArray(x) ? x.join(",") : x);
      }
      function stringify4(x) {
        return new _Code(safeStringify(x));
      }
      exports.stringify = stringify4;
      function safeStringify(x) {
        return JSON.stringify(x).replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
      }
      exports.safeStringify = safeStringify;
      function getProperty(key) {
        return typeof key == "string" && exports.IDENTIFIER.test(key) ? new _Code(`.${key}`) : _`[${key}]`;
      }
      exports.getProperty = getProperty;
      function getEsmExportName(key) {
        if (typeof key == "string" && exports.IDENTIFIER.test(key)) {
          return new _Code(`${key}`);
        }
        throw new Error(`CodeGen: invalid export name: ${key}, use explicit $id name mapping`);
      }
      exports.getEsmExportName = getEsmExportName;
      function regexpCode(rx) {
        return new _Code(rx.toString());
      }
      exports.regexpCode = regexpCode;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/codegen/scope.js
  var require_scope = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/codegen/scope.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.ValueScope = exports.ValueScopeName = exports.Scope = exports.varKinds = exports.UsedValueState = void 0;
      var code_1 = require_code();
      var ValueError = class extends Error {
        constructor(name) {
          super(`CodeGen: "code" for ${name} not defined`);
          this.value = name.value;
        }
      };
      var UsedValueState;
      (function(UsedValueState2) {
        UsedValueState2[UsedValueState2["Started"] = 0] = "Started";
        UsedValueState2[UsedValueState2["Completed"] = 1] = "Completed";
      })(UsedValueState || (exports.UsedValueState = UsedValueState = {}));
      exports.varKinds = {
        const: new code_1.Name("const"),
        let: new code_1.Name("let"),
        var: new code_1.Name("var")
      };
      var Scope = class {
        constructor({ prefixes, parent } = {}) {
          this._names = {};
          this._prefixes = prefixes;
          this._parent = parent;
        }
        toName(nameOrPrefix) {
          return nameOrPrefix instanceof code_1.Name ? nameOrPrefix : this.name(nameOrPrefix);
        }
        name(prefix) {
          return new code_1.Name(this._newName(prefix));
        }
        _newName(prefix) {
          const ng = this._names[prefix] || this._nameGroup(prefix);
          return `${prefix}${ng.index++}`;
        }
        _nameGroup(prefix) {
          var _a, _b;
          if (((_b = (_a = this._parent) === null || _a === void 0 ? void 0 : _a._prefixes) === null || _b === void 0 ? void 0 : _b.has(prefix)) || this._prefixes && !this._prefixes.has(prefix)) {
            throw new Error(`CodeGen: prefix "${prefix}" is not allowed in this scope`);
          }
          return this._names[prefix] = { prefix, index: 0 };
        }
      };
      exports.Scope = Scope;
      var ValueScopeName = class extends code_1.Name {
        constructor(prefix, nameStr) {
          super(nameStr);
          this.prefix = prefix;
        }
        setValue(value, { property, itemIndex }) {
          this.value = value;
          this.scopePath = (0, code_1._)`.${new code_1.Name(property)}[${itemIndex}]`;
        }
      };
      exports.ValueScopeName = ValueScopeName;
      var line = (0, code_1._)`\n`;
      var ValueScope = class extends Scope {
        constructor(opts) {
          super(opts);
          this._values = {};
          this._scope = opts.scope;
          this.opts = { ...opts, _n: opts.lines ? line : code_1.nil };
        }
        get() {
          return this._scope;
        }
        name(prefix) {
          return new ValueScopeName(prefix, this._newName(prefix));
        }
        value(nameOrPrefix, value) {
          var _a;
          if (value.ref === void 0)
            throw new Error("CodeGen: ref must be passed in value");
          const name = this.toName(nameOrPrefix);
          const { prefix } = name;
          const valueKey = (_a = value.key) !== null && _a !== void 0 ? _a : value.ref;
          let vs = this._values[prefix];
          if (vs) {
            const _name = vs.get(valueKey);
            if (_name)
              return _name;
          } else {
            vs = this._values[prefix] = /* @__PURE__ */ new Map();
          }
          vs.set(valueKey, name);
          const s = this._scope[prefix] || (this._scope[prefix] = []);
          const itemIndex = s.length;
          s[itemIndex] = value.ref;
          name.setValue(value, { property: prefix, itemIndex });
          return name;
        }
        getValue(prefix, keyOrRef) {
          const vs = this._values[prefix];
          if (!vs)
            return;
          return vs.get(keyOrRef);
        }
        scopeRefs(scopeName, values = this._values) {
          return this._reduceValues(values, (name) => {
            if (name.scopePath === void 0)
              throw new Error(`CodeGen: name "${name}" has no value`);
            return (0, code_1._)`${scopeName}${name.scopePath}`;
          });
        }
        scopeCode(values = this._values, usedValues, getCode) {
          return this._reduceValues(values, (name) => {
            if (name.value === void 0)
              throw new Error(`CodeGen: name "${name}" has no value`);
            return name.value.code;
          }, usedValues, getCode);
        }
        _reduceValues(values, valueCode, usedValues = {}, getCode) {
          let code = code_1.nil;
          for (const prefix in values) {
            const vs = values[prefix];
            if (!vs)
              continue;
            const nameSet = usedValues[prefix] = usedValues[prefix] || /* @__PURE__ */ new Map();
            vs.forEach((name) => {
              if (nameSet.has(name))
                return;
              nameSet.set(name, UsedValueState.Started);
              let c = valueCode(name);
              if (c) {
                const def = this.opts.es5 ? exports.varKinds.var : exports.varKinds.const;
                code = (0, code_1._)`${code}${def} ${name} = ${c};${this.opts._n}`;
              } else if (c = getCode === null || getCode === void 0 ? void 0 : getCode(name)) {
                code = (0, code_1._)`${code}${c}${this.opts._n}`;
              } else {
                throw new ValueError(name);
              }
              nameSet.set(name, UsedValueState.Completed);
            });
          }
          return code;
        }
      };
      exports.ValueScope = ValueScope;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/codegen/index.js
  var require_codegen = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/codegen/index.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.or = exports.and = exports.not = exports.CodeGen = exports.operators = exports.varKinds = exports.ValueScopeName = exports.ValueScope = exports.Scope = exports.Name = exports.regexpCode = exports.stringify = exports.getProperty = exports.nil = exports.strConcat = exports.str = exports._ = void 0;
      var code_1 = require_code();
      var scope_1 = require_scope();
      var code_2 = require_code();
      Object.defineProperty(exports, "_", { enumerable: true, get: function() {
        return code_2._;
      } });
      Object.defineProperty(exports, "str", { enumerable: true, get: function() {
        return code_2.str;
      } });
      Object.defineProperty(exports, "strConcat", { enumerable: true, get: function() {
        return code_2.strConcat;
      } });
      Object.defineProperty(exports, "nil", { enumerable: true, get: function() {
        return code_2.nil;
      } });
      Object.defineProperty(exports, "getProperty", { enumerable: true, get: function() {
        return code_2.getProperty;
      } });
      Object.defineProperty(exports, "stringify", { enumerable: true, get: function() {
        return code_2.stringify;
      } });
      Object.defineProperty(exports, "regexpCode", { enumerable: true, get: function() {
        return code_2.regexpCode;
      } });
      Object.defineProperty(exports, "Name", { enumerable: true, get: function() {
        return code_2.Name;
      } });
      var scope_2 = require_scope();
      Object.defineProperty(exports, "Scope", { enumerable: true, get: function() {
        return scope_2.Scope;
      } });
      Object.defineProperty(exports, "ValueScope", { enumerable: true, get: function() {
        return scope_2.ValueScope;
      } });
      Object.defineProperty(exports, "ValueScopeName", { enumerable: true, get: function() {
        return scope_2.ValueScopeName;
      } });
      Object.defineProperty(exports, "varKinds", { enumerable: true, get: function() {
        return scope_2.varKinds;
      } });
      exports.operators = {
        GT: new code_1._Code(">"),
        GTE: new code_1._Code(">="),
        LT: new code_1._Code("<"),
        LTE: new code_1._Code("<="),
        EQ: new code_1._Code("==="),
        NEQ: new code_1._Code("!=="),
        NOT: new code_1._Code("!"),
        OR: new code_1._Code("||"),
        AND: new code_1._Code("&&"),
        ADD: new code_1._Code("+")
      };
      var Node = class {
        optimizeNodes() {
          return this;
        }
        optimizeNames(_names, _constants) {
          return this;
        }
      };
      var Def = class extends Node {
        constructor(varKind, name, rhs) {
          super();
          this.varKind = varKind;
          this.name = name;
          this.rhs = rhs;
        }
        render({ es5, _n }) {
          const varKind = es5 ? scope_1.varKinds.var : this.varKind;
          const rhs = this.rhs === void 0 ? "" : ` = ${this.rhs}`;
          return `${varKind} ${this.name}${rhs};` + _n;
        }
        optimizeNames(names, constants) {
          if (!names[this.name.str])
            return;
          if (this.rhs)
            this.rhs = optimizeExpr(this.rhs, names, constants);
          return this;
        }
        get names() {
          return this.rhs instanceof code_1._CodeOrName ? this.rhs.names : {};
        }
      };
      var Assign = class extends Node {
        constructor(lhs, rhs, sideEffects) {
          super();
          this.lhs = lhs;
          this.rhs = rhs;
          this.sideEffects = sideEffects;
        }
        render({ _n }) {
          return `${this.lhs} = ${this.rhs};` + _n;
        }
        optimizeNames(names, constants) {
          if (this.lhs instanceof code_1.Name && !names[this.lhs.str] && !this.sideEffects)
            return;
          this.rhs = optimizeExpr(this.rhs, names, constants);
          return this;
        }
        get names() {
          const names = this.lhs instanceof code_1.Name ? {} : { ...this.lhs.names };
          return addExprNames(names, this.rhs);
        }
      };
      var AssignOp = class extends Assign {
        constructor(lhs, op, rhs, sideEffects) {
          super(lhs, rhs, sideEffects);
          this.op = op;
        }
        render({ _n }) {
          return `${this.lhs} ${this.op}= ${this.rhs};` + _n;
        }
      };
      var Label = class extends Node {
        constructor(label) {
          super();
          this.label = label;
          this.names = {};
        }
        render({ _n }) {
          return `${this.label}:` + _n;
        }
      };
      var Break = class extends Node {
        constructor(label) {
          super();
          this.label = label;
          this.names = {};
        }
        render({ _n }) {
          const label = this.label ? ` ${this.label}` : "";
          return `break${label};` + _n;
        }
      };
      var Throw = class extends Node {
        constructor(error) {
          super();
          this.error = error;
        }
        render({ _n }) {
          return `throw ${this.error};` + _n;
        }
        get names() {
          return this.error.names;
        }
      };
      var AnyCode = class extends Node {
        constructor(code) {
          super();
          this.code = code;
        }
        render({ _n }) {
          return `${this.code};` + _n;
        }
        optimizeNodes() {
          return `${this.code}` ? this : void 0;
        }
        optimizeNames(names, constants) {
          this.code = optimizeExpr(this.code, names, constants);
          return this;
        }
        get names() {
          return this.code instanceof code_1._CodeOrName ? this.code.names : {};
        }
      };
      var ParentNode = class extends Node {
        constructor(nodes = []) {
          super();
          this.nodes = nodes;
        }
        render(opts) {
          return this.nodes.reduce((code, n) => code + n.render(opts), "");
        }
        optimizeNodes() {
          const { nodes } = this;
          let i = nodes.length;
          while (i--) {
            const n = nodes[i].optimizeNodes();
            if (Array.isArray(n))
              nodes.splice(i, 1, ...n);
            else if (n)
              nodes[i] = n;
            else
              nodes.splice(i, 1);
          }
          return nodes.length > 0 ? this : void 0;
        }
        optimizeNames(names, constants) {
          const { nodes } = this;
          let i = nodes.length;
          while (i--) {
            const n = nodes[i];
            if (n.optimizeNames(names, constants))
              continue;
            subtractNames(names, n.names);
            nodes.splice(i, 1);
          }
          return nodes.length > 0 ? this : void 0;
        }
        get names() {
          return this.nodes.reduce((names, n) => addNames(names, n.names), {});
        }
      };
      var BlockNode = class extends ParentNode {
        render(opts) {
          return "{" + opts._n + super.render(opts) + "}" + opts._n;
        }
      };
      var Root = class extends ParentNode {
      };
      var Else = class extends BlockNode {
      };
      Else.kind = "else";
      var If = class _If extends BlockNode {
        constructor(condition, nodes) {
          super(nodes);
          this.condition = condition;
        }
        render(opts) {
          let code = `if(${this.condition})` + super.render(opts);
          if (this.else)
            code += "else " + this.else.render(opts);
          return code;
        }
        optimizeNodes() {
          super.optimizeNodes();
          const cond = this.condition;
          if (cond === true)
            return this.nodes;
          let e = this.else;
          if (e) {
            const ns = e.optimizeNodes();
            e = this.else = Array.isArray(ns) ? new Else(ns) : ns;
          }
          if (e) {
            if (cond === false)
              return e instanceof _If ? e : e.nodes;
            if (this.nodes.length)
              return this;
            return new _If(not(cond), e instanceof _If ? [e] : e.nodes);
          }
          if (cond === false || !this.nodes.length)
            return void 0;
          return this;
        }
        optimizeNames(names, constants) {
          var _a;
          this.else = (_a = this.else) === null || _a === void 0 ? void 0 : _a.optimizeNames(names, constants);
          if (!(super.optimizeNames(names, constants) || this.else))
            return;
          this.condition = optimizeExpr(this.condition, names, constants);
          return this;
        }
        get names() {
          const names = super.names;
          addExprNames(names, this.condition);
          if (this.else)
            addNames(names, this.else.names);
          return names;
        }
      };
      If.kind = "if";
      var For = class extends BlockNode {
      };
      For.kind = "for";
      var ForLoop = class extends For {
        constructor(iteration) {
          super();
          this.iteration = iteration;
        }
        render(opts) {
          return `for(${this.iteration})` + super.render(opts);
        }
        optimizeNames(names, constants) {
          if (!super.optimizeNames(names, constants))
            return;
          this.iteration = optimizeExpr(this.iteration, names, constants);
          return this;
        }
        get names() {
          return addNames(super.names, this.iteration.names);
        }
      };
      var ForRange = class extends For {
        constructor(varKind, name, from, to) {
          super();
          this.varKind = varKind;
          this.name = name;
          this.from = from;
          this.to = to;
        }
        render(opts) {
          const varKind = opts.es5 ? scope_1.varKinds.var : this.varKind;
          const { name, from, to } = this;
          return `for(${varKind} ${name}=${from}; ${name}<${to}; ${name}++)` + super.render(opts);
        }
        get names() {
          const names = addExprNames(super.names, this.from);
          return addExprNames(names, this.to);
        }
      };
      var ForIter = class extends For {
        constructor(loop, varKind, name, iterable) {
          super();
          this.loop = loop;
          this.varKind = varKind;
          this.name = name;
          this.iterable = iterable;
        }
        render(opts) {
          return `for(${this.varKind} ${this.name} ${this.loop} ${this.iterable})` + super.render(opts);
        }
        optimizeNames(names, constants) {
          if (!super.optimizeNames(names, constants))
            return;
          this.iterable = optimizeExpr(this.iterable, names, constants);
          return this;
        }
        get names() {
          return addNames(super.names, this.iterable.names);
        }
      };
      var Func = class extends BlockNode {
        constructor(name, args, async) {
          super();
          this.name = name;
          this.args = args;
          this.async = async;
        }
        render(opts) {
          const _async = this.async ? "async " : "";
          return `${_async}function ${this.name}(${this.args})` + super.render(opts);
        }
      };
      Func.kind = "func";
      var Return = class extends ParentNode {
        render(opts) {
          return "return " + super.render(opts);
        }
      };
      Return.kind = "return";
      var Try = class extends BlockNode {
        render(opts) {
          let code = "try" + super.render(opts);
          if (this.catch)
            code += this.catch.render(opts);
          if (this.finally)
            code += this.finally.render(opts);
          return code;
        }
        optimizeNodes() {
          var _a, _b;
          super.optimizeNodes();
          (_a = this.catch) === null || _a === void 0 ? void 0 : _a.optimizeNodes();
          (_b = this.finally) === null || _b === void 0 ? void 0 : _b.optimizeNodes();
          return this;
        }
        optimizeNames(names, constants) {
          var _a, _b;
          super.optimizeNames(names, constants);
          (_a = this.catch) === null || _a === void 0 ? void 0 : _a.optimizeNames(names, constants);
          (_b = this.finally) === null || _b === void 0 ? void 0 : _b.optimizeNames(names, constants);
          return this;
        }
        get names() {
          const names = super.names;
          if (this.catch)
            addNames(names, this.catch.names);
          if (this.finally)
            addNames(names, this.finally.names);
          return names;
        }
      };
      var Catch = class extends BlockNode {
        constructor(error) {
          super();
          this.error = error;
        }
        render(opts) {
          return `catch(${this.error})` + super.render(opts);
        }
      };
      Catch.kind = "catch";
      var Finally = class extends BlockNode {
        render(opts) {
          return "finally" + super.render(opts);
        }
      };
      Finally.kind = "finally";
      var CodeGen = class {
        constructor(extScope, opts = {}) {
          this._values = {};
          this._blockStarts = [];
          this._constants = {};
          this.opts = { ...opts, _n: opts.lines ? "\n" : "" };
          this._extScope = extScope;
          this._scope = new scope_1.Scope({ parent: extScope });
          this._nodes = [new Root()];
        }
        toString() {
          return this._root.render(this.opts);
        }
        // returns unique name in the internal scope
        name(prefix) {
          return this._scope.name(prefix);
        }
        // reserves unique name in the external scope
        scopeName(prefix) {
          return this._extScope.name(prefix);
        }
        // reserves unique name in the external scope and assigns value to it
        scopeValue(prefixOrName, value) {
          const name = this._extScope.value(prefixOrName, value);
          const vs = this._values[name.prefix] || (this._values[name.prefix] = /* @__PURE__ */ new Set());
          vs.add(name);
          return name;
        }
        getScopeValue(prefix, keyOrRef) {
          return this._extScope.getValue(prefix, keyOrRef);
        }
        // return code that assigns values in the external scope to the names that are used internally
        // (same names that were returned by gen.scopeName or gen.scopeValue)
        scopeRefs(scopeName) {
          return this._extScope.scopeRefs(scopeName, this._values);
        }
        scopeCode() {
          return this._extScope.scopeCode(this._values);
        }
        _def(varKind, nameOrPrefix, rhs, constant) {
          const name = this._scope.toName(nameOrPrefix);
          if (rhs !== void 0 && constant)
            this._constants[name.str] = rhs;
          this._leafNode(new Def(varKind, name, rhs));
          return name;
        }
        // `const` declaration (`var` in es5 mode)
        const(nameOrPrefix, rhs, _constant) {
          return this._def(scope_1.varKinds.const, nameOrPrefix, rhs, _constant);
        }
        // `let` declaration with optional assignment (`var` in es5 mode)
        let(nameOrPrefix, rhs, _constant) {
          return this._def(scope_1.varKinds.let, nameOrPrefix, rhs, _constant);
        }
        // `var` declaration with optional assignment
        var(nameOrPrefix, rhs, _constant) {
          return this._def(scope_1.varKinds.var, nameOrPrefix, rhs, _constant);
        }
        // assignment code
        assign(lhs, rhs, sideEffects) {
          return this._leafNode(new Assign(lhs, rhs, sideEffects));
        }
        // `+=` code
        add(lhs, rhs) {
          return this._leafNode(new AssignOp(lhs, exports.operators.ADD, rhs));
        }
        // appends passed SafeExpr to code or executes Block
        code(c) {
          if (typeof c == "function")
            c();
          else if (c !== code_1.nil)
            this._leafNode(new AnyCode(c));
          return this;
        }
        // returns code for object literal for the passed argument list of key-value pairs
        object(...keyValues) {
          const code = ["{"];
          for (const [key, value] of keyValues) {
            if (code.length > 1)
              code.push(",");
            code.push(key);
            if (key !== value || this.opts.es5) {
              code.push(":");
              (0, code_1.addCodeArg)(code, value);
            }
          }
          code.push("}");
          return new code_1._Code(code);
        }
        // `if` clause (or statement if `thenBody` and, optionally, `elseBody` are passed)
        if(condition, thenBody, elseBody) {
          this._blockNode(new If(condition));
          if (thenBody && elseBody) {
            this.code(thenBody).else().code(elseBody).endIf();
          } else if (thenBody) {
            this.code(thenBody).endIf();
          } else if (elseBody) {
            throw new Error('CodeGen: "else" body without "then" body');
          }
          return this;
        }
        // `else if` clause - invalid without `if` or after `else` clauses
        elseIf(condition) {
          return this._elseNode(new If(condition));
        }
        // `else` clause - only valid after `if` or `else if` clauses
        else() {
          return this._elseNode(new Else());
        }
        // end `if` statement (needed if gen.if was used only with condition)
        endIf() {
          return this._endBlockNode(If, Else);
        }
        _for(node, forBody) {
          this._blockNode(node);
          if (forBody)
            this.code(forBody).endFor();
          return this;
        }
        // a generic `for` clause (or statement if `forBody` is passed)
        for(iteration, forBody) {
          return this._for(new ForLoop(iteration), forBody);
        }
        // `for` statement for a range of values
        forRange(nameOrPrefix, from, to, forBody, varKind = this.opts.es5 ? scope_1.varKinds.var : scope_1.varKinds.let) {
          const name = this._scope.toName(nameOrPrefix);
          return this._for(new ForRange(varKind, name, from, to), () => forBody(name));
        }
        // `for-of` statement (in es5 mode replace with a normal for loop)
        forOf(nameOrPrefix, iterable, forBody, varKind = scope_1.varKinds.const) {
          const name = this._scope.toName(nameOrPrefix);
          if (this.opts.es5) {
            const arr = iterable instanceof code_1.Name ? iterable : this.var("_arr", iterable);
            return this.forRange("_i", 0, (0, code_1._)`${arr}.length`, (i) => {
              this.var(name, (0, code_1._)`${arr}[${i}]`);
              forBody(name);
            });
          }
          return this._for(new ForIter("of", varKind, name, iterable), () => forBody(name));
        }
        // `for-in` statement.
        // With option `ownProperties` replaced with a `for-of` loop for object keys
        forIn(nameOrPrefix, obj, forBody, varKind = this.opts.es5 ? scope_1.varKinds.var : scope_1.varKinds.const) {
          if (this.opts.ownProperties) {
            return this.forOf(nameOrPrefix, (0, code_1._)`Object.keys(${obj})`, forBody);
          }
          const name = this._scope.toName(nameOrPrefix);
          return this._for(new ForIter("in", varKind, name, obj), () => forBody(name));
        }
        // end `for` loop
        endFor() {
          return this._endBlockNode(For);
        }
        // `label` statement
        label(label) {
          return this._leafNode(new Label(label));
        }
        // `break` statement
        break(label) {
          return this._leafNode(new Break(label));
        }
        // `return` statement
        return(value) {
          const node = new Return();
          this._blockNode(node);
          this.code(value);
          if (node.nodes.length !== 1)
            throw new Error('CodeGen: "return" should have one node');
          return this._endBlockNode(Return);
        }
        // `try` statement
        try(tryBody, catchCode, finallyCode) {
          if (!catchCode && !finallyCode)
            throw new Error('CodeGen: "try" without "catch" and "finally"');
          const node = new Try();
          this._blockNode(node);
          this.code(tryBody);
          if (catchCode) {
            const error = this.name("e");
            this._currNode = node.catch = new Catch(error);
            catchCode(error);
          }
          if (finallyCode) {
            this._currNode = node.finally = new Finally();
            this.code(finallyCode);
          }
          return this._endBlockNode(Catch, Finally);
        }
        // `throw` statement
        throw(error) {
          return this._leafNode(new Throw(error));
        }
        // start self-balancing block
        block(body, nodeCount) {
          this._blockStarts.push(this._nodes.length);
          if (body)
            this.code(body).endBlock(nodeCount);
          return this;
        }
        // end the current self-balancing block
        endBlock(nodeCount) {
          const len = this._blockStarts.pop();
          if (len === void 0)
            throw new Error("CodeGen: not in self-balancing block");
          const toClose = this._nodes.length - len;
          if (toClose < 0 || nodeCount !== void 0 && toClose !== nodeCount) {
            throw new Error(`CodeGen: wrong number of nodes: ${toClose} vs ${nodeCount} expected`);
          }
          this._nodes.length = len;
          return this;
        }
        // `function` heading (or definition if funcBody is passed)
        func(name, args = code_1.nil, async, funcBody) {
          this._blockNode(new Func(name, args, async));
          if (funcBody)
            this.code(funcBody).endFunc();
          return this;
        }
        // end function definition
        endFunc() {
          return this._endBlockNode(Func);
        }
        optimize(n = 1) {
          while (n-- > 0) {
            this._root.optimizeNodes();
            this._root.optimizeNames(this._root.names, this._constants);
          }
        }
        _leafNode(node) {
          this._currNode.nodes.push(node);
          return this;
        }
        _blockNode(node) {
          this._currNode.nodes.push(node);
          this._nodes.push(node);
        }
        _endBlockNode(N1, N2) {
          const n = this._currNode;
          if (n instanceof N1 || N2 && n instanceof N2) {
            this._nodes.pop();
            return this;
          }
          throw new Error(`CodeGen: not in block "${N2 ? `${N1.kind}/${N2.kind}` : N1.kind}"`);
        }
        _elseNode(node) {
          const n = this._currNode;
          if (!(n instanceof If)) {
            throw new Error('CodeGen: "else" without "if"');
          }
          this._currNode = n.else = node;
          return this;
        }
        get _root() {
          return this._nodes[0];
        }
        get _currNode() {
          const ns = this._nodes;
          return ns[ns.length - 1];
        }
        set _currNode(node) {
          const ns = this._nodes;
          ns[ns.length - 1] = node;
        }
      };
      exports.CodeGen = CodeGen;
      function addNames(names, from) {
        for (const n in from)
          names[n] = (names[n] || 0) + (from[n] || 0);
        return names;
      }
      function addExprNames(names, from) {
        return from instanceof code_1._CodeOrName ? addNames(names, from.names) : names;
      }
      function optimizeExpr(expr, names, constants) {
        if (expr instanceof code_1.Name)
          return replaceName(expr);
        if (!canOptimize(expr))
          return expr;
        return new code_1._Code(expr._items.reduce((items, c) => {
          if (c instanceof code_1.Name)
            c = replaceName(c);
          if (c instanceof code_1._Code)
            items.push(...c._items);
          else
            items.push(c);
          return items;
        }, []));
        function replaceName(n) {
          const c = constants[n.str];
          if (c === void 0 || names[n.str] !== 1)
            return n;
          delete names[n.str];
          return c;
        }
        function canOptimize(e) {
          return e instanceof code_1._Code && e._items.some((c) => c instanceof code_1.Name && names[c.str] === 1 && constants[c.str] !== void 0);
        }
      }
      function subtractNames(names, from) {
        for (const n in from)
          names[n] = (names[n] || 0) - (from[n] || 0);
      }
      function not(x) {
        return typeof x == "boolean" || typeof x == "number" || x === null ? !x : (0, code_1._)`!${par(x)}`;
      }
      exports.not = not;
      var andCode = mappend(exports.operators.AND);
      function and(...args) {
        return args.reduce(andCode);
      }
      exports.and = and;
      var orCode = mappend(exports.operators.OR);
      function or(...args) {
        return args.reduce(orCode);
      }
      exports.or = or;
      function mappend(op) {
        return (x, y) => x === code_1.nil ? y : y === code_1.nil ? x : (0, code_1._)`${par(x)} ${op} ${par(y)}`;
      }
      function par(x) {
        return x instanceof code_1.Name ? x : (0, code_1._)`(${x})`;
      }
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/util.js
  var require_util = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/util.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.checkStrictMode = exports.getErrorPath = exports.Type = exports.useFunc = exports.setEvaluated = exports.evaluatedPropsToName = exports.mergeEvaluated = exports.eachItem = exports.unescapeJsonPointer = exports.escapeJsonPointer = exports.escapeFragment = exports.unescapeFragment = exports.schemaRefOrVal = exports.schemaHasRulesButRef = exports.schemaHasRules = exports.checkUnknownRules = exports.alwaysValidSchema = exports.toHash = void 0;
      var codegen_1 = require_codegen();
      var code_1 = require_code();
      function toHash(arr) {
        const hash = {};
        for (const item of arr)
          hash[item] = true;
        return hash;
      }
      exports.toHash = toHash;
      function alwaysValidSchema(it, schema4) {
        if (typeof schema4 == "boolean")
          return schema4;
        if (Object.keys(schema4).length === 0)
          return true;
        checkUnknownRules(it, schema4);
        return !schemaHasRules(schema4, it.self.RULES.all);
      }
      exports.alwaysValidSchema = alwaysValidSchema;
      function checkUnknownRules(it, schema4 = it.schema) {
        const { opts, self } = it;
        if (!opts.strictSchema)
          return;
        if (typeof schema4 === "boolean")
          return;
        const rules = self.RULES.keywords;
        for (const key in schema4) {
          if (!rules[key])
            checkStrictMode(it, `unknown keyword: "${key}"`);
        }
      }
      exports.checkUnknownRules = checkUnknownRules;
      function schemaHasRules(schema4, rules) {
        if (typeof schema4 == "boolean")
          return !schema4;
        for (const key in schema4)
          if (rules[key])
            return true;
        return false;
      }
      exports.schemaHasRules = schemaHasRules;
      function schemaHasRulesButRef(schema4, RULES) {
        if (typeof schema4 == "boolean")
          return !schema4;
        for (const key in schema4)
          if (key !== "$ref" && RULES.all[key])
            return true;
        return false;
      }
      exports.schemaHasRulesButRef = schemaHasRulesButRef;
      function schemaRefOrVal({ topSchemaRef, schemaPath }, schema4, keyword, $data) {
        if (!$data) {
          if (typeof schema4 == "number" || typeof schema4 == "boolean")
            return schema4;
          if (typeof schema4 == "string")
            return (0, codegen_1._)`${schema4}`;
        }
        return (0, codegen_1._)`${topSchemaRef}${schemaPath}${(0, codegen_1.getProperty)(keyword)}`;
      }
      exports.schemaRefOrVal = schemaRefOrVal;
      function unescapeFragment(str) {
        return unescapeJsonPointer(decodeURIComponent(str));
      }
      exports.unescapeFragment = unescapeFragment;
      function escapeFragment(str) {
        return encodeURIComponent(escapeJsonPointer(str));
      }
      exports.escapeFragment = escapeFragment;
      function escapeJsonPointer(str) {
        if (typeof str == "number")
          return `${str}`;
        return str.replace(/~/g, "~0").replace(/\//g, "~1");
      }
      exports.escapeJsonPointer = escapeJsonPointer;
      function unescapeJsonPointer(str) {
        return str.replace(/~1/g, "/").replace(/~0/g, "~");
      }
      exports.unescapeJsonPointer = unescapeJsonPointer;
      function eachItem(xs, f) {
        if (Array.isArray(xs)) {
          for (const x of xs)
            f(x);
        } else {
          f(xs);
        }
      }
      exports.eachItem = eachItem;
      function makeMergeEvaluated({ mergeNames, mergeToName, mergeValues, resultToName }) {
        return (gen, from, to, toName) => {
          const res = to === void 0 ? from : to instanceof codegen_1.Name ? (from instanceof codegen_1.Name ? mergeNames(gen, from, to) : mergeToName(gen, from, to), to) : from instanceof codegen_1.Name ? (mergeToName(gen, to, from), from) : mergeValues(from, to);
          return toName === codegen_1.Name && !(res instanceof codegen_1.Name) ? resultToName(gen, res) : res;
        };
      }
      exports.mergeEvaluated = {
        props: makeMergeEvaluated({
          mergeNames: (gen, from, to) => gen.if((0, codegen_1._)`${to} !== true && ${from} !== undefined`, () => {
            gen.if((0, codegen_1._)`${from} === true`, () => gen.assign(to, true), () => gen.assign(to, (0, codegen_1._)`${to} || {}`).code((0, codegen_1._)`Object.assign(${to}, ${from})`));
          }),
          mergeToName: (gen, from, to) => gen.if((0, codegen_1._)`${to} !== true`, () => {
            if (from === true) {
              gen.assign(to, true);
            } else {
              gen.assign(to, (0, codegen_1._)`${to} || {}`);
              setEvaluated(gen, to, from);
            }
          }),
          mergeValues: (from, to) => from === true ? true : { ...from, ...to },
          resultToName: evaluatedPropsToName
        }),
        items: makeMergeEvaluated({
          mergeNames: (gen, from, to) => gen.if((0, codegen_1._)`${to} !== true && ${from} !== undefined`, () => gen.assign(to, (0, codegen_1._)`${from} === true ? true : ${to} > ${from} ? ${to} : ${from}`)),
          mergeToName: (gen, from, to) => gen.if((0, codegen_1._)`${to} !== true`, () => gen.assign(to, from === true ? true : (0, codegen_1._)`${to} > ${from} ? ${to} : ${from}`)),
          mergeValues: (from, to) => from === true ? true : Math.max(from, to),
          resultToName: (gen, items) => gen.var("items", items)
        })
      };
      function evaluatedPropsToName(gen, ps) {
        if (ps === true)
          return gen.var("props", true);
        const props = gen.var("props", (0, codegen_1._)`{}`);
        if (ps !== void 0)
          setEvaluated(gen, props, ps);
        return props;
      }
      exports.evaluatedPropsToName = evaluatedPropsToName;
      function setEvaluated(gen, props, ps) {
        Object.keys(ps).forEach((p) => gen.assign((0, codegen_1._)`${props}${(0, codegen_1.getProperty)(p)}`, true));
      }
      exports.setEvaluated = setEvaluated;
      var snippets = {};
      function useFunc(gen, f) {
        return gen.scopeValue("func", {
          ref: f,
          code: snippets[f.code] || (snippets[f.code] = new code_1._Code(f.code))
        });
      }
      exports.useFunc = useFunc;
      var Type;
      (function(Type2) {
        Type2[Type2["Num"] = 0] = "Num";
        Type2[Type2["Str"] = 1] = "Str";
      })(Type || (exports.Type = Type = {}));
      function getErrorPath(dataProp, dataPropType, jsPropertySyntax) {
        if (dataProp instanceof codegen_1.Name) {
          const isNumber = dataPropType === Type.Num;
          return jsPropertySyntax ? isNumber ? (0, codegen_1._)`"[" + ${dataProp} + "]"` : (0, codegen_1._)`"['" + ${dataProp} + "']"` : isNumber ? (0, codegen_1._)`"/" + ${dataProp}` : (0, codegen_1._)`"/" + ${dataProp}.replace(/~/g, "~0").replace(/\\//g, "~1")`;
        }
        return jsPropertySyntax ? (0, codegen_1.getProperty)(dataProp).toString() : "/" + escapeJsonPointer(dataProp);
      }
      exports.getErrorPath = getErrorPath;
      function checkStrictMode(it, msg, mode = it.opts.strictSchema) {
        if (!mode)
          return;
        msg = `strict mode: ${msg}`;
        if (mode === true)
          throw new Error(msg);
        it.self.logger.warn(msg);
      }
      exports.checkStrictMode = checkStrictMode;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/names.js
  var require_names = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/names.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var codegen_1 = require_codegen();
      var names = {
        // validation function arguments
        data: new codegen_1.Name("data"),
        // data passed to validation function
        // args passed from referencing schema
        valCxt: new codegen_1.Name("valCxt"),
        // validation/data context - should not be used directly, it is destructured to the names below
        instancePath: new codegen_1.Name("instancePath"),
        parentData: new codegen_1.Name("parentData"),
        parentDataProperty: new codegen_1.Name("parentDataProperty"),
        rootData: new codegen_1.Name("rootData"),
        // root data - same as the data passed to the first/top validation function
        dynamicAnchors: new codegen_1.Name("dynamicAnchors"),
        // used to support recursiveRef and dynamicRef
        // function scoped variables
        vErrors: new codegen_1.Name("vErrors"),
        // null or array of validation errors
        errors: new codegen_1.Name("errors"),
        // counter of validation errors
        this: new codegen_1.Name("this"),
        // "globals"
        self: new codegen_1.Name("self"),
        scope: new codegen_1.Name("scope"),
        // JTD serialize/parse name for JSON string and position
        json: new codegen_1.Name("json"),
        jsonPos: new codegen_1.Name("jsonPos"),
        jsonLen: new codegen_1.Name("jsonLen"),
        jsonPart: new codegen_1.Name("jsonPart")
      };
      exports.default = names;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/errors.js
  var require_errors = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/errors.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.extendErrors = exports.resetErrorsCount = exports.reportExtraError = exports.reportError = exports.keyword$DataError = exports.keywordError = void 0;
      var codegen_1 = require_codegen();
      var util_1 = require_util();
      var names_1 = require_names();
      exports.keywordError = {
        message: ({ keyword }) => (0, codegen_1.str)`must pass "${keyword}" keyword validation`
      };
      exports.keyword$DataError = {
        message: ({ keyword, schemaType }) => schemaType ? (0, codegen_1.str)`"${keyword}" keyword must be ${schemaType} ($data)` : (0, codegen_1.str)`"${keyword}" keyword is invalid ($data)`
      };
      function reportError(cxt, error = exports.keywordError, errorPaths, overrideAllErrors) {
        const { it } = cxt;
        const { gen, compositeRule, allErrors } = it;
        const errObj = errorObjectCode(cxt, error, errorPaths);
        if (overrideAllErrors !== null && overrideAllErrors !== void 0 ? overrideAllErrors : compositeRule || allErrors) {
          addError(gen, errObj);
        } else {
          returnErrors(it, (0, codegen_1._)`[${errObj}]`);
        }
      }
      exports.reportError = reportError;
      function reportExtraError(cxt, error = exports.keywordError, errorPaths) {
        const { it } = cxt;
        const { gen, compositeRule, allErrors } = it;
        const errObj = errorObjectCode(cxt, error, errorPaths);
        addError(gen, errObj);
        if (!(compositeRule || allErrors)) {
          returnErrors(it, names_1.default.vErrors);
        }
      }
      exports.reportExtraError = reportExtraError;
      function resetErrorsCount(gen, errsCount) {
        gen.assign(names_1.default.errors, errsCount);
        gen.if((0, codegen_1._)`${names_1.default.vErrors} !== null`, () => gen.if(errsCount, () => gen.assign((0, codegen_1._)`${names_1.default.vErrors}.length`, errsCount), () => gen.assign(names_1.default.vErrors, null)));
      }
      exports.resetErrorsCount = resetErrorsCount;
      function extendErrors({ gen, keyword, schemaValue, data, errsCount, it }) {
        if (errsCount === void 0)
          throw new Error("ajv implementation error");
        const err = gen.name("err");
        gen.forRange("i", errsCount, names_1.default.errors, (i) => {
          gen.const(err, (0, codegen_1._)`${names_1.default.vErrors}[${i}]`);
          gen.if((0, codegen_1._)`${err}.instancePath === undefined`, () => gen.assign((0, codegen_1._)`${err}.instancePath`, (0, codegen_1.strConcat)(names_1.default.instancePath, it.errorPath)));
          gen.assign((0, codegen_1._)`${err}.schemaPath`, (0, codegen_1.str)`${it.errSchemaPath}/${keyword}`);
          if (it.opts.verbose) {
            gen.assign((0, codegen_1._)`${err}.schema`, schemaValue);
            gen.assign((0, codegen_1._)`${err}.data`, data);
          }
        });
      }
      exports.extendErrors = extendErrors;
      function addError(gen, errObj) {
        const err = gen.const("err", errObj);
        gen.if((0, codegen_1._)`${names_1.default.vErrors} === null`, () => gen.assign(names_1.default.vErrors, (0, codegen_1._)`[${err}]`), (0, codegen_1._)`${names_1.default.vErrors}.push(${err})`);
        gen.code((0, codegen_1._)`${names_1.default.errors}++`);
      }
      function returnErrors(it, errs) {
        const { gen, validateName, schemaEnv } = it;
        if (schemaEnv.$async) {
          gen.throw((0, codegen_1._)`new ${it.ValidationError}(${errs})`);
        } else {
          gen.assign((0, codegen_1._)`${validateName}.errors`, errs);
          gen.return(false);
        }
      }
      var E = {
        keyword: new codegen_1.Name("keyword"),
        schemaPath: new codegen_1.Name("schemaPath"),
        // also used in JTD errors
        params: new codegen_1.Name("params"),
        propertyName: new codegen_1.Name("propertyName"),
        message: new codegen_1.Name("message"),
        schema: new codegen_1.Name("schema"),
        parentSchema: new codegen_1.Name("parentSchema")
      };
      function errorObjectCode(cxt, error, errorPaths) {
        const { createErrors } = cxt.it;
        if (createErrors === false)
          return (0, codegen_1._)`{}`;
        return errorObject(cxt, error, errorPaths);
      }
      function errorObject(cxt, error, errorPaths = {}) {
        const { gen, it } = cxt;
        const keyValues = [
          errorInstancePath(it, errorPaths),
          errorSchemaPath(cxt, errorPaths)
        ];
        extraErrorProps(cxt, error, keyValues);
        return gen.object(...keyValues);
      }
      function errorInstancePath({ errorPath }, { instancePath }) {
        const instPath = instancePath ? (0, codegen_1.str)`${errorPath}${(0, util_1.getErrorPath)(instancePath, util_1.Type.Str)}` : errorPath;
        return [names_1.default.instancePath, (0, codegen_1.strConcat)(names_1.default.instancePath, instPath)];
      }
      function errorSchemaPath({ keyword, it: { errSchemaPath } }, { schemaPath, parentSchema }) {
        let schPath = parentSchema ? errSchemaPath : (0, codegen_1.str)`${errSchemaPath}/${keyword}`;
        if (schemaPath) {
          schPath = (0, codegen_1.str)`${schPath}${(0, util_1.getErrorPath)(schemaPath, util_1.Type.Str)}`;
        }
        return [E.schemaPath, schPath];
      }
      function extraErrorProps(cxt, { params, message }, keyValues) {
        const { keyword, data, schemaValue, it } = cxt;
        const { opts, propertyName, topSchemaRef, schemaPath } = it;
        keyValues.push([E.keyword, keyword], [E.params, typeof params == "function" ? params(cxt) : params || (0, codegen_1._)`{}`]);
        if (opts.messages) {
          keyValues.push([E.message, typeof message == "function" ? message(cxt) : message]);
        }
        if (opts.verbose) {
          keyValues.push([E.schema, schemaValue], [E.parentSchema, (0, codegen_1._)`${topSchemaRef}${schemaPath}`], [names_1.default.data, data]);
        }
        if (propertyName)
          keyValues.push([E.propertyName, propertyName]);
      }
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/boolSchema.js
  var require_boolSchema = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/boolSchema.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.boolOrEmptySchema = exports.topBoolOrEmptySchema = void 0;
      var errors_1 = require_errors();
      var codegen_1 = require_codegen();
      var names_1 = require_names();
      var boolError = {
        message: "boolean schema is false"
      };
      function topBoolOrEmptySchema(it) {
        const { gen, schema: schema4, validateName } = it;
        if (schema4 === false) {
          falseSchemaError(it, false);
        } else if (typeof schema4 == "object" && schema4.$async === true) {
          gen.return(names_1.default.data);
        } else {
          gen.assign((0, codegen_1._)`${validateName}.errors`, null);
          gen.return(true);
        }
      }
      exports.topBoolOrEmptySchema = topBoolOrEmptySchema;
      function boolOrEmptySchema(it, valid) {
        const { gen, schema: schema4 } = it;
        if (schema4 === false) {
          gen.var(valid, false);
          falseSchemaError(it);
        } else {
          gen.var(valid, true);
        }
      }
      exports.boolOrEmptySchema = boolOrEmptySchema;
      function falseSchemaError(it, overrideAllErrors) {
        const { gen, data } = it;
        const cxt = {
          gen,
          keyword: "false schema",
          data,
          schema: false,
          schemaCode: false,
          schemaValue: false,
          params: {},
          it
        };
        (0, errors_1.reportError)(cxt, boolError, void 0, overrideAllErrors);
      }
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/rules.js
  var require_rules = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/rules.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.getRules = exports.isJSONType = void 0;
      var _jsonTypes = ["string", "number", "integer", "boolean", "null", "object", "array"];
      var jsonTypes = new Set(_jsonTypes);
      function isJSONType(x) {
        return typeof x == "string" && jsonTypes.has(x);
      }
      exports.isJSONType = isJSONType;
      function getRules() {
        const groups = {
          number: { type: "number", rules: [] },
          string: { type: "string", rules: [] },
          array: { type: "array", rules: [] },
          object: { type: "object", rules: [] }
        };
        return {
          types: { ...groups, integer: true, boolean: true, null: true },
          rules: [{ rules: [] }, groups.number, groups.string, groups.array, groups.object],
          post: { rules: [] },
          all: {},
          keywords: {}
        };
      }
      exports.getRules = getRules;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/applicability.js
  var require_applicability = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/applicability.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.shouldUseRule = exports.shouldUseGroup = exports.schemaHasRulesForType = void 0;
      function schemaHasRulesForType({ schema: schema4, self }, type) {
        const group = self.RULES.types[type];
        return group && group !== true && shouldUseGroup(schema4, group);
      }
      exports.schemaHasRulesForType = schemaHasRulesForType;
      function shouldUseGroup(schema4, group) {
        return group.rules.some((rule) => shouldUseRule(schema4, rule));
      }
      exports.shouldUseGroup = shouldUseGroup;
      function shouldUseRule(schema4, rule) {
        var _a;
        return schema4[rule.keyword] !== void 0 || ((_a = rule.definition.implements) === null || _a === void 0 ? void 0 : _a.some((kwd) => schema4[kwd] !== void 0));
      }
      exports.shouldUseRule = shouldUseRule;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/dataType.js
  var require_dataType = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/dataType.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.reportTypeError = exports.checkDataTypes = exports.checkDataType = exports.coerceAndCheckDataType = exports.getJSONTypes = exports.getSchemaTypes = exports.DataType = void 0;
      var rules_1 = require_rules();
      var applicability_1 = require_applicability();
      var errors_1 = require_errors();
      var codegen_1 = require_codegen();
      var util_1 = require_util();
      var DataType;
      (function(DataType2) {
        DataType2[DataType2["Correct"] = 0] = "Correct";
        DataType2[DataType2["Wrong"] = 1] = "Wrong";
      })(DataType || (exports.DataType = DataType = {}));
      function getSchemaTypes(schema4) {
        const types = getJSONTypes(schema4.type);
        const hasNull = types.includes("null");
        if (hasNull) {
          if (schema4.nullable === false)
            throw new Error("type: null contradicts nullable: false");
        } else {
          if (!types.length && schema4.nullable !== void 0) {
            throw new Error('"nullable" cannot be used without "type"');
          }
          if (schema4.nullable === true)
            types.push("null");
        }
        return types;
      }
      exports.getSchemaTypes = getSchemaTypes;
      function getJSONTypes(ts) {
        const types = Array.isArray(ts) ? ts : ts ? [ts] : [];
        if (types.every(rules_1.isJSONType))
          return types;
        throw new Error("type must be JSONType or JSONType[]: " + types.join(","));
      }
      exports.getJSONTypes = getJSONTypes;
      function coerceAndCheckDataType(it, types) {
        const { gen, data, opts } = it;
        const coerceTo = coerceToTypes(types, opts.coerceTypes);
        const checkTypes = types.length > 0 && !(coerceTo.length === 0 && types.length === 1 && (0, applicability_1.schemaHasRulesForType)(it, types[0]));
        if (checkTypes) {
          const wrongType = checkDataTypes(types, data, opts.strictNumbers, DataType.Wrong);
          gen.if(wrongType, () => {
            if (coerceTo.length)
              coerceData(it, types, coerceTo);
            else
              reportTypeError(it);
          });
        }
        return checkTypes;
      }
      exports.coerceAndCheckDataType = coerceAndCheckDataType;
      var COERCIBLE = /* @__PURE__ */ new Set(["string", "number", "integer", "boolean", "null"]);
      function coerceToTypes(types, coerceTypes) {
        return coerceTypes ? types.filter((t) => COERCIBLE.has(t) || coerceTypes === "array" && t === "array") : [];
      }
      function coerceData(it, types, coerceTo) {
        const { gen, data, opts } = it;
        const dataType = gen.let("dataType", (0, codegen_1._)`typeof ${data}`);
        const coerced = gen.let("coerced", (0, codegen_1._)`undefined`);
        if (opts.coerceTypes === "array") {
          gen.if((0, codegen_1._)`${dataType} == 'object' && Array.isArray(${data}) && ${data}.length == 1`, () => gen.assign(data, (0, codegen_1._)`${data}[0]`).assign(dataType, (0, codegen_1._)`typeof ${data}`).if(checkDataTypes(types, data, opts.strictNumbers), () => gen.assign(coerced, data)));
        }
        gen.if((0, codegen_1._)`${coerced} !== undefined`);
        for (const t of coerceTo) {
          if (COERCIBLE.has(t) || t === "array" && opts.coerceTypes === "array") {
            coerceSpecificType(t);
          }
        }
        gen.else();
        reportTypeError(it);
        gen.endIf();
        gen.if((0, codegen_1._)`${coerced} !== undefined`, () => {
          gen.assign(data, coerced);
          assignParentData(it, coerced);
        });
        function coerceSpecificType(t) {
          switch (t) {
            case "string":
              gen.elseIf((0, codegen_1._)`${dataType} == "number" || ${dataType} == "boolean"`).assign(coerced, (0, codegen_1._)`"" + ${data}`).elseIf((0, codegen_1._)`${data} === null`).assign(coerced, (0, codegen_1._)`""`);
              return;
            case "number":
              gen.elseIf((0, codegen_1._)`${dataType} == "boolean" || ${data} === null
              || (${dataType} == "string" && ${data} && ${data} == +${data})`).assign(coerced, (0, codegen_1._)`+${data}`);
              return;
            case "integer":
              gen.elseIf((0, codegen_1._)`${dataType} === "boolean" || ${data} === null
              || (${dataType} === "string" && ${data} && ${data} == +${data} && !(${data} % 1))`).assign(coerced, (0, codegen_1._)`+${data}`);
              return;
            case "boolean":
              gen.elseIf((0, codegen_1._)`${data} === "false" || ${data} === 0 || ${data} === null`).assign(coerced, false).elseIf((0, codegen_1._)`${data} === "true" || ${data} === 1`).assign(coerced, true);
              return;
            case "null":
              gen.elseIf((0, codegen_1._)`${data} === "" || ${data} === 0 || ${data} === false`);
              gen.assign(coerced, null);
              return;
            case "array":
              gen.elseIf((0, codegen_1._)`${dataType} === "string" || ${dataType} === "number"
              || ${dataType} === "boolean" || ${data} === null`).assign(coerced, (0, codegen_1._)`[${data}]`);
          }
        }
      }
      function assignParentData({ gen, parentData, parentDataProperty }, expr) {
        gen.if((0, codegen_1._)`${parentData} !== undefined`, () => gen.assign((0, codegen_1._)`${parentData}[${parentDataProperty}]`, expr));
      }
      function checkDataType(dataType, data, strictNums, correct = DataType.Correct) {
        const EQ = correct === DataType.Correct ? codegen_1.operators.EQ : codegen_1.operators.NEQ;
        let cond;
        switch (dataType) {
          case "null":
            return (0, codegen_1._)`${data} ${EQ} null`;
          case "array":
            cond = (0, codegen_1._)`Array.isArray(${data})`;
            break;
          case "object":
            cond = (0, codegen_1._)`${data} && typeof ${data} == "object" && !Array.isArray(${data})`;
            break;
          case "integer":
            cond = numCond((0, codegen_1._)`!(${data} % 1) && !isNaN(${data})`);
            break;
          case "number":
            cond = numCond();
            break;
          default:
            return (0, codegen_1._)`typeof ${data} ${EQ} ${dataType}`;
        }
        return correct === DataType.Correct ? cond : (0, codegen_1.not)(cond);
        function numCond(_cond = codegen_1.nil) {
          return (0, codegen_1.and)((0, codegen_1._)`typeof ${data} == "number"`, _cond, strictNums ? (0, codegen_1._)`isFinite(${data})` : codegen_1.nil);
        }
      }
      exports.checkDataType = checkDataType;
      function checkDataTypes(dataTypes, data, strictNums, correct) {
        if (dataTypes.length === 1) {
          return checkDataType(dataTypes[0], data, strictNums, correct);
        }
        let cond;
        const types = (0, util_1.toHash)(dataTypes);
        if (types.array && types.object) {
          const notObj = (0, codegen_1._)`typeof ${data} != "object"`;
          cond = types.null ? notObj : (0, codegen_1._)`!${data} || ${notObj}`;
          delete types.null;
          delete types.array;
          delete types.object;
        } else {
          cond = codegen_1.nil;
        }
        if (types.number)
          delete types.integer;
        for (const t in types)
          cond = (0, codegen_1.and)(cond, checkDataType(t, data, strictNums, correct));
        return cond;
      }
      exports.checkDataTypes = checkDataTypes;
      var typeError = {
        message: ({ schema: schema4 }) => `must be ${schema4}`,
        params: ({ schema: schema4, schemaValue }) => typeof schema4 == "string" ? (0, codegen_1._)`{type: ${schema4}}` : (0, codegen_1._)`{type: ${schemaValue}}`
      };
      function reportTypeError(it) {
        const cxt = getTypeErrorContext(it);
        (0, errors_1.reportError)(cxt, typeError);
      }
      exports.reportTypeError = reportTypeError;
      function getTypeErrorContext(it) {
        const { gen, data, schema: schema4 } = it;
        const schemaCode = (0, util_1.schemaRefOrVal)(it, schema4, "type");
        return {
          gen,
          keyword: "type",
          data,
          schema: schema4.type,
          schemaCode,
          schemaValue: schemaCode,
          parentSchema: schema4,
          params: {},
          it
        };
      }
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/defaults.js
  var require_defaults = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/defaults.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.assignDefaults = void 0;
      var codegen_1 = require_codegen();
      var util_1 = require_util();
      function assignDefaults(it, ty) {
        const { properties, items } = it.schema;
        if (ty === "object" && properties) {
          for (const key in properties) {
            assignDefault(it, key, properties[key].default);
          }
        } else if (ty === "array" && Array.isArray(items)) {
          items.forEach((sch, i) => assignDefault(it, i, sch.default));
        }
      }
      exports.assignDefaults = assignDefaults;
      function assignDefault(it, prop, defaultValue) {
        const { gen, compositeRule, data, opts } = it;
        if (defaultValue === void 0)
          return;
        const childData = (0, codegen_1._)`${data}${(0, codegen_1.getProperty)(prop)}`;
        if (compositeRule) {
          (0, util_1.checkStrictMode)(it, `default is ignored for: ${childData}`);
          return;
        }
        let condition = (0, codegen_1._)`${childData} === undefined`;
        if (opts.useDefaults === "empty") {
          condition = (0, codegen_1._)`${condition} || ${childData} === null || ${childData} === ""`;
        }
        gen.if(condition, (0, codegen_1._)`${childData} = ${(0, codegen_1.stringify)(defaultValue)}`);
      }
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/code.js
  var require_code2 = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/code.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.validateUnion = exports.validateArray = exports.usePattern = exports.callValidateCode = exports.schemaProperties = exports.allSchemaProperties = exports.noPropertyInData = exports.propertyInData = exports.isOwnProperty = exports.hasPropFunc = exports.reportMissingProp = exports.checkMissingProp = exports.checkReportMissingProp = void 0;
      var codegen_1 = require_codegen();
      var util_1 = require_util();
      var names_1 = require_names();
      var util_2 = require_util();
      function checkReportMissingProp(cxt, prop) {
        const { gen, data, it } = cxt;
        gen.if(noPropertyInData(gen, data, prop, it.opts.ownProperties), () => {
          cxt.setParams({ missingProperty: (0, codegen_1._)`${prop}` }, true);
          cxt.error();
        });
      }
      exports.checkReportMissingProp = checkReportMissingProp;
      function checkMissingProp({ gen, data, it: { opts } }, properties, missing) {
        return (0, codegen_1.or)(...properties.map((prop) => (0, codegen_1.and)(noPropertyInData(gen, data, prop, opts.ownProperties), (0, codegen_1._)`${missing} = ${prop}`)));
      }
      exports.checkMissingProp = checkMissingProp;
      function reportMissingProp(cxt, missing) {
        cxt.setParams({ missingProperty: missing }, true);
        cxt.error();
      }
      exports.reportMissingProp = reportMissingProp;
      function hasPropFunc(gen) {
        return gen.scopeValue("func", {
          // eslint-disable-next-line @typescript-eslint/unbound-method
          ref: Object.prototype.hasOwnProperty,
          code: (0, codegen_1._)`Object.prototype.hasOwnProperty`
        });
      }
      exports.hasPropFunc = hasPropFunc;
      function isOwnProperty(gen, data, property) {
        return (0, codegen_1._)`${hasPropFunc(gen)}.call(${data}, ${property})`;
      }
      exports.isOwnProperty = isOwnProperty;
      function propertyInData(gen, data, property, ownProperties) {
        const cond = (0, codegen_1._)`${data}${(0, codegen_1.getProperty)(property)} !== undefined`;
        return ownProperties ? (0, codegen_1._)`${cond} && ${isOwnProperty(gen, data, property)}` : cond;
      }
      exports.propertyInData = propertyInData;
      function noPropertyInData(gen, data, property, ownProperties) {
        const cond = (0, codegen_1._)`${data}${(0, codegen_1.getProperty)(property)} === undefined`;
        return ownProperties ? (0, codegen_1.or)(cond, (0, codegen_1.not)(isOwnProperty(gen, data, property))) : cond;
      }
      exports.noPropertyInData = noPropertyInData;
      function allSchemaProperties(schemaMap) {
        return schemaMap ? Object.keys(schemaMap).filter((p) => p !== "__proto__") : [];
      }
      exports.allSchemaProperties = allSchemaProperties;
      function schemaProperties(it, schemaMap) {
        return allSchemaProperties(schemaMap).filter((p) => !(0, util_1.alwaysValidSchema)(it, schemaMap[p]));
      }
      exports.schemaProperties = schemaProperties;
      function callValidateCode({ schemaCode, data, it: { gen, topSchemaRef, schemaPath, errorPath }, it }, func, context, passSchema) {
        const dataAndSchema = passSchema ? (0, codegen_1._)`${schemaCode}, ${data}, ${topSchemaRef}${schemaPath}` : data;
        const valCxt = [
          [names_1.default.instancePath, (0, codegen_1.strConcat)(names_1.default.instancePath, errorPath)],
          [names_1.default.parentData, it.parentData],
          [names_1.default.parentDataProperty, it.parentDataProperty],
          [names_1.default.rootData, names_1.default.rootData]
        ];
        if (it.opts.dynamicRef)
          valCxt.push([names_1.default.dynamicAnchors, names_1.default.dynamicAnchors]);
        const args = (0, codegen_1._)`${dataAndSchema}, ${gen.object(...valCxt)}`;
        return context !== codegen_1.nil ? (0, codegen_1._)`${func}.call(${context}, ${args})` : (0, codegen_1._)`${func}(${args})`;
      }
      exports.callValidateCode = callValidateCode;
      var newRegExp = (0, codegen_1._)`new RegExp`;
      function usePattern({ gen, it: { opts } }, pattern) {
        const u = opts.unicodeRegExp ? "u" : "";
        const { regExp } = opts.code;
        const rx = regExp(pattern, u);
        return gen.scopeValue("pattern", {
          key: rx.toString(),
          ref: rx,
          code: (0, codegen_1._)`${regExp.code === "new RegExp" ? newRegExp : (0, util_2.useFunc)(gen, regExp)}(${pattern}, ${u})`
        });
      }
      exports.usePattern = usePattern;
      function validateArray(cxt) {
        const { gen, data, keyword, it } = cxt;
        const valid = gen.name("valid");
        if (it.allErrors) {
          const validArr = gen.let("valid", true);
          validateItems(() => gen.assign(validArr, false));
          return validArr;
        }
        gen.var(valid, true);
        validateItems(() => gen.break());
        return valid;
        function validateItems(notValid) {
          const len = gen.const("len", (0, codegen_1._)`${data}.length`);
          gen.forRange("i", 0, len, (i) => {
            cxt.subschema({
              keyword,
              dataProp: i,
              dataPropType: util_1.Type.Num
            }, valid);
            gen.if((0, codegen_1.not)(valid), notValid);
          });
        }
      }
      exports.validateArray = validateArray;
      function validateUnion(cxt) {
        const { gen, schema: schema4, keyword, it } = cxt;
        if (!Array.isArray(schema4))
          throw new Error("ajv implementation error");
        const alwaysValid = schema4.some((sch) => (0, util_1.alwaysValidSchema)(it, sch));
        if (alwaysValid && !it.opts.unevaluated)
          return;
        const valid = gen.let("valid", false);
        const schValid = gen.name("_valid");
        gen.block(() => schema4.forEach((_sch, i) => {
          const schCxt = cxt.subschema({
            keyword,
            schemaProp: i,
            compositeRule: true
          }, schValid);
          gen.assign(valid, (0, codegen_1._)`${valid} || ${schValid}`);
          const merged = cxt.mergeValidEvaluated(schCxt, schValid);
          if (!merged)
            gen.if((0, codegen_1.not)(valid));
        }));
        cxt.result(valid, () => cxt.reset(), () => cxt.error(true));
      }
      exports.validateUnion = validateUnion;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/keyword.js
  var require_keyword = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/keyword.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.validateKeywordUsage = exports.validSchemaType = exports.funcKeywordCode = exports.macroKeywordCode = void 0;
      var codegen_1 = require_codegen();
      var names_1 = require_names();
      var code_1 = require_code2();
      var errors_1 = require_errors();
      function macroKeywordCode(cxt, def) {
        const { gen, keyword, schema: schema4, parentSchema, it } = cxt;
        const macroSchema = def.macro.call(it.self, schema4, parentSchema, it);
        const schemaRef = useKeyword(gen, keyword, macroSchema);
        if (it.opts.validateSchema !== false)
          it.self.validateSchema(macroSchema, true);
        const valid = gen.name("valid");
        cxt.subschema({
          schema: macroSchema,
          schemaPath: codegen_1.nil,
          errSchemaPath: `${it.errSchemaPath}/${keyword}`,
          topSchemaRef: schemaRef,
          compositeRule: true
        }, valid);
        cxt.pass(valid, () => cxt.error(true));
      }
      exports.macroKeywordCode = macroKeywordCode;
      function funcKeywordCode(cxt, def) {
        var _a;
        const { gen, keyword, schema: schema4, parentSchema, $data, it } = cxt;
        checkAsyncKeyword(it, def);
        const validate = !$data && def.compile ? def.compile.call(it.self, schema4, parentSchema, it) : def.validate;
        const validateRef = useKeyword(gen, keyword, validate);
        const valid = gen.let("valid");
        cxt.block$data(valid, validateKeyword);
        cxt.ok((_a = def.valid) !== null && _a !== void 0 ? _a : valid);
        function validateKeyword() {
          if (def.errors === false) {
            assignValid();
            if (def.modifying)
              modifyData(cxt);
            reportErrs(() => cxt.error());
          } else {
            const ruleErrs = def.async ? validateAsync() : validateSync();
            if (def.modifying)
              modifyData(cxt);
            reportErrs(() => addErrs(cxt, ruleErrs));
          }
        }
        function validateAsync() {
          const ruleErrs = gen.let("ruleErrs", null);
          gen.try(() => assignValid((0, codegen_1._)`await `), (e) => gen.assign(valid, false).if((0, codegen_1._)`${e} instanceof ${it.ValidationError}`, () => gen.assign(ruleErrs, (0, codegen_1._)`${e}.errors`), () => gen.throw(e)));
          return ruleErrs;
        }
        function validateSync() {
          const validateErrs = (0, codegen_1._)`${validateRef}.errors`;
          gen.assign(validateErrs, null);
          assignValid(codegen_1.nil);
          return validateErrs;
        }
        function assignValid(_await = def.async ? (0, codegen_1._)`await ` : codegen_1.nil) {
          const passCxt = it.opts.passContext ? names_1.default.this : names_1.default.self;
          const passSchema = !("compile" in def && !$data || def.schema === false);
          gen.assign(valid, (0, codegen_1._)`${_await}${(0, code_1.callValidateCode)(cxt, validateRef, passCxt, passSchema)}`, def.modifying);
        }
        function reportErrs(errors) {
          var _a2;
          gen.if((0, codegen_1.not)((_a2 = def.valid) !== null && _a2 !== void 0 ? _a2 : valid), errors);
        }
      }
      exports.funcKeywordCode = funcKeywordCode;
      function modifyData(cxt) {
        const { gen, data, it } = cxt;
        gen.if(it.parentData, () => gen.assign(data, (0, codegen_1._)`${it.parentData}[${it.parentDataProperty}]`));
      }
      function addErrs(cxt, errs) {
        const { gen } = cxt;
        gen.if((0, codegen_1._)`Array.isArray(${errs})`, () => {
          gen.assign(names_1.default.vErrors, (0, codegen_1._)`${names_1.default.vErrors} === null ? ${errs} : ${names_1.default.vErrors}.concat(${errs})`).assign(names_1.default.errors, (0, codegen_1._)`${names_1.default.vErrors}.length`);
          (0, errors_1.extendErrors)(cxt);
        }, () => cxt.error());
      }
      function checkAsyncKeyword({ schemaEnv }, def) {
        if (def.async && !schemaEnv.$async)
          throw new Error("async keyword in sync schema");
      }
      function useKeyword(gen, keyword, result) {
        if (result === void 0)
          throw new Error(`keyword "${keyword}" failed to compile`);
        return gen.scopeValue("keyword", typeof result == "function" ? { ref: result } : { ref: result, code: (0, codegen_1.stringify)(result) });
      }
      function validSchemaType(schema4, schemaType, allowUndefined = false) {
        return !schemaType.length || schemaType.some((st) => st === "array" ? Array.isArray(schema4) : st === "object" ? schema4 && typeof schema4 == "object" && !Array.isArray(schema4) : typeof schema4 == st || allowUndefined && typeof schema4 == "undefined");
      }
      exports.validSchemaType = validSchemaType;
      function validateKeywordUsage({ schema: schema4, opts, self, errSchemaPath }, def, keyword) {
        if (Array.isArray(def.keyword) ? !def.keyword.includes(keyword) : def.keyword !== keyword) {
          throw new Error("ajv implementation error");
        }
        const deps = def.dependencies;
        if (deps === null || deps === void 0 ? void 0 : deps.some((kwd) => !Object.prototype.hasOwnProperty.call(schema4, kwd))) {
          throw new Error(`parent schema must have dependencies of ${keyword}: ${deps.join(",")}`);
        }
        if (def.validateSchema) {
          const valid = def.validateSchema(schema4[keyword]);
          if (!valid) {
            const msg = `keyword "${keyword}" value is invalid at path "${errSchemaPath}": ` + self.errorsText(def.validateSchema.errors);
            if (opts.validateSchema === "log")
              self.logger.error(msg);
            else
              throw new Error(msg);
          }
        }
      }
      exports.validateKeywordUsage = validateKeywordUsage;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/subschema.js
  var require_subschema = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/subschema.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.extendSubschemaMode = exports.extendSubschemaData = exports.getSubschema = void 0;
      var codegen_1 = require_codegen();
      var util_1 = require_util();
      function getSubschema(it, { keyword, schemaProp, schema: schema4, schemaPath, errSchemaPath, topSchemaRef }) {
        if (keyword !== void 0 && schema4 !== void 0) {
          throw new Error('both "keyword" and "schema" passed, only one allowed');
        }
        if (keyword !== void 0) {
          const sch = it.schema[keyword];
          return schemaProp === void 0 ? {
            schema: sch,
            schemaPath: (0, codegen_1._)`${it.schemaPath}${(0, codegen_1.getProperty)(keyword)}`,
            errSchemaPath: `${it.errSchemaPath}/${keyword}`
          } : {
            schema: sch[schemaProp],
            schemaPath: (0, codegen_1._)`${it.schemaPath}${(0, codegen_1.getProperty)(keyword)}${(0, codegen_1.getProperty)(schemaProp)}`,
            errSchemaPath: `${it.errSchemaPath}/${keyword}/${(0, util_1.escapeFragment)(schemaProp)}`
          };
        }
        if (schema4 !== void 0) {
          if (schemaPath === void 0 || errSchemaPath === void 0 || topSchemaRef === void 0) {
            throw new Error('"schemaPath", "errSchemaPath" and "topSchemaRef" are required with "schema"');
          }
          return {
            schema: schema4,
            schemaPath,
            topSchemaRef,
            errSchemaPath
          };
        }
        throw new Error('either "keyword" or "schema" must be passed');
      }
      exports.getSubschema = getSubschema;
      function extendSubschemaData(subschema, it, { dataProp, dataPropType: dpType, data, dataTypes, propertyName }) {
        if (data !== void 0 && dataProp !== void 0) {
          throw new Error('both "data" and "dataProp" passed, only one allowed');
        }
        const { gen } = it;
        if (dataProp !== void 0) {
          const { errorPath, dataPathArr, opts } = it;
          const nextData = gen.let("data", (0, codegen_1._)`${it.data}${(0, codegen_1.getProperty)(dataProp)}`, true);
          dataContextProps(nextData);
          subschema.errorPath = (0, codegen_1.str)`${errorPath}${(0, util_1.getErrorPath)(dataProp, dpType, opts.jsPropertySyntax)}`;
          subschema.parentDataProperty = (0, codegen_1._)`${dataProp}`;
          subschema.dataPathArr = [...dataPathArr, subschema.parentDataProperty];
        }
        if (data !== void 0) {
          const nextData = data instanceof codegen_1.Name ? data : gen.let("data", data, true);
          dataContextProps(nextData);
          if (propertyName !== void 0)
            subschema.propertyName = propertyName;
        }
        if (dataTypes)
          subschema.dataTypes = dataTypes;
        function dataContextProps(_nextData) {
          subschema.data = _nextData;
          subschema.dataLevel = it.dataLevel + 1;
          subschema.dataTypes = [];
          it.definedProperties = /* @__PURE__ */ new Set();
          subschema.parentData = it.data;
          subschema.dataNames = [...it.dataNames, _nextData];
        }
      }
      exports.extendSubschemaData = extendSubschemaData;
      function extendSubschemaMode(subschema, { jtdDiscriminator, jtdMetadata, compositeRule, createErrors, allErrors }) {
        if (compositeRule !== void 0)
          subschema.compositeRule = compositeRule;
        if (createErrors !== void 0)
          subschema.createErrors = createErrors;
        if (allErrors !== void 0)
          subschema.allErrors = allErrors;
        subschema.jtdDiscriminator = jtdDiscriminator;
        subschema.jtdMetadata = jtdMetadata;
      }
      exports.extendSubschemaMode = extendSubschemaMode;
    }
  });

  // redprompt/node_modules/.pnpm/fast-deep-equal@3.1.3/node_modules/fast-deep-equal/index.js
  var require_fast_deep_equal = __commonJS({
    "redprompt/node_modules/.pnpm/fast-deep-equal@3.1.3/node_modules/fast-deep-equal/index.js"(exports, module) {
      "use strict";
      module.exports = function equal(a, b) {
        if (a === b) return true;
        if (a && b && typeof a == "object" && typeof b == "object") {
          if (a.constructor !== b.constructor) return false;
          var length, i, keys;
          if (Array.isArray(a)) {
            length = a.length;
            if (length != b.length) return false;
            for (i = length; i-- !== 0; )
              if (!equal(a[i], b[i])) return false;
            return true;
          }
          if (a.constructor === RegExp) return a.source === b.source && a.flags === b.flags;
          if (a.valueOf !== Object.prototype.valueOf) return a.valueOf() === b.valueOf();
          if (a.toString !== Object.prototype.toString) return a.toString() === b.toString();
          keys = Object.keys(a);
          length = keys.length;
          if (length !== Object.keys(b).length) return false;
          for (i = length; i-- !== 0; )
            if (!Object.prototype.hasOwnProperty.call(b, keys[i])) return false;
          for (i = length; i-- !== 0; ) {
            var key = keys[i];
            if (!equal(a[key], b[key])) return false;
          }
          return true;
        }
        return a !== a && b !== b;
      };
    }
  });

  // redprompt/node_modules/.pnpm/json-schema-traverse@1.0.0/node_modules/json-schema-traverse/index.js
  var require_json_schema_traverse = __commonJS({
    "redprompt/node_modules/.pnpm/json-schema-traverse@1.0.0/node_modules/json-schema-traverse/index.js"(exports, module) {
      "use strict";
      var traverse = module.exports = function(schema4, opts, cb) {
        if (typeof opts == "function") {
          cb = opts;
          opts = {};
        }
        cb = opts.cb || cb;
        var pre = typeof cb == "function" ? cb : cb.pre || function() {
        };
        var post = cb.post || function() {
        };
        _traverse(opts, pre, post, schema4, "", schema4);
      };
      traverse.keywords = {
        additionalItems: true,
        items: true,
        contains: true,
        additionalProperties: true,
        propertyNames: true,
        not: true,
        if: true,
        then: true,
        else: true
      };
      traverse.arrayKeywords = {
        items: true,
        allOf: true,
        anyOf: true,
        oneOf: true
      };
      traverse.propsKeywords = {
        $defs: true,
        definitions: true,
        properties: true,
        patternProperties: true,
        dependencies: true
      };
      traverse.skipKeywords = {
        default: true,
        enum: true,
        const: true,
        required: true,
        maximum: true,
        minimum: true,
        exclusiveMaximum: true,
        exclusiveMinimum: true,
        multipleOf: true,
        maxLength: true,
        minLength: true,
        pattern: true,
        format: true,
        maxItems: true,
        minItems: true,
        uniqueItems: true,
        maxProperties: true,
        minProperties: true
      };
      function _traverse(opts, pre, post, schema4, jsonPtr, rootSchema, parentJsonPtr, parentKeyword, parentSchema, keyIndex) {
        if (schema4 && typeof schema4 == "object" && !Array.isArray(schema4)) {
          pre(schema4, jsonPtr, rootSchema, parentJsonPtr, parentKeyword, parentSchema, keyIndex);
          for (var key in schema4) {
            var sch = schema4[key];
            if (Array.isArray(sch)) {
              if (key in traverse.arrayKeywords) {
                for (var i = 0; i < sch.length; i++)
                  _traverse(opts, pre, post, sch[i], jsonPtr + "/" + key + "/" + i, rootSchema, jsonPtr, key, schema4, i);
              }
            } else if (key in traverse.propsKeywords) {
              if (sch && typeof sch == "object") {
                for (var prop in sch)
                  _traverse(opts, pre, post, sch[prop], jsonPtr + "/" + key + "/" + escapeJsonPtr(prop), rootSchema, jsonPtr, key, schema4, prop);
              }
            } else if (key in traverse.keywords || opts.allKeys && !(key in traverse.skipKeywords)) {
              _traverse(opts, pre, post, sch, jsonPtr + "/" + key, rootSchema, jsonPtr, key, schema4);
            }
          }
          post(schema4, jsonPtr, rootSchema, parentJsonPtr, parentKeyword, parentSchema, keyIndex);
        }
      }
      function escapeJsonPtr(str) {
        return str.replace(/~/g, "~0").replace(/\//g, "~1");
      }
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/resolve.js
  var require_resolve = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/resolve.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.getSchemaRefs = exports.resolveUrl = exports.normalizeId = exports._getFullPath = exports.getFullPath = exports.inlineRef = void 0;
      var util_1 = require_util();
      var equal = require_fast_deep_equal();
      var traverse = require_json_schema_traverse();
      var SIMPLE_INLINED = /* @__PURE__ */ new Set([
        "type",
        "format",
        "pattern",
        "maxLength",
        "minLength",
        "maxProperties",
        "minProperties",
        "maxItems",
        "minItems",
        "maximum",
        "minimum",
        "uniqueItems",
        "multipleOf",
        "required",
        "enum",
        "const"
      ]);
      function inlineRef(schema4, limit = true) {
        if (typeof schema4 == "boolean")
          return true;
        if (limit === true)
          return !hasRef(schema4);
        if (!limit)
          return false;
        return countKeys(schema4) <= limit;
      }
      exports.inlineRef = inlineRef;
      var REF_KEYWORDS = /* @__PURE__ */ new Set([
        "$ref",
        "$recursiveRef",
        "$recursiveAnchor",
        "$dynamicRef",
        "$dynamicAnchor"
      ]);
      function hasRef(schema4) {
        for (const key in schema4) {
          if (REF_KEYWORDS.has(key))
            return true;
          const sch = schema4[key];
          if (Array.isArray(sch) && sch.some(hasRef))
            return true;
          if (typeof sch == "object" && hasRef(sch))
            return true;
        }
        return false;
      }
      function countKeys(schema4) {
        let count = 0;
        for (const key in schema4) {
          if (key === "$ref")
            return Infinity;
          count++;
          if (SIMPLE_INLINED.has(key))
            continue;
          if (typeof schema4[key] == "object") {
            (0, util_1.eachItem)(schema4[key], (sch) => count += countKeys(sch));
          }
          if (count === Infinity)
            return Infinity;
        }
        return count;
      }
      function getFullPath(resolver, id = "", normalize) {
        if (normalize !== false)
          id = normalizeId(id);
        const p = resolver.parse(id);
        return _getFullPath(resolver, p);
      }
      exports.getFullPath = getFullPath;
      function _getFullPath(resolver, p) {
        const serialized = resolver.serialize(p);
        return serialized.split("#")[0] + "#";
      }
      exports._getFullPath = _getFullPath;
      var TRAILING_SLASH_HASH = /#\/?$/;
      function normalizeId(id) {
        return id ? id.replace(TRAILING_SLASH_HASH, "") : "";
      }
      exports.normalizeId = normalizeId;
      function resolveUrl(resolver, baseId, id) {
        id = normalizeId(id);
        return resolver.resolve(baseId, id);
      }
      exports.resolveUrl = resolveUrl;
      var ANCHOR = /^[a-z_][-a-z0-9._]*$/i;
      function getSchemaRefs(schema4, baseId) {
        if (typeof schema4 == "boolean")
          return {};
        const { schemaId, uriResolver } = this.opts;
        const schId = normalizeId(schema4[schemaId] || baseId);
        const baseIds = { "": schId };
        const pathPrefix = getFullPath(uriResolver, schId, false);
        const localRefs = {};
        const schemaRefs = /* @__PURE__ */ new Set();
        traverse(schema4, { allKeys: true }, (sch, jsonPtr, _, parentJsonPtr) => {
          if (parentJsonPtr === void 0)
            return;
          const fullPath = pathPrefix + jsonPtr;
          let innerBaseId = baseIds[parentJsonPtr];
          if (typeof sch[schemaId] == "string")
            innerBaseId = addRef.call(this, sch[schemaId]);
          addAnchor.call(this, sch.$anchor);
          addAnchor.call(this, sch.$dynamicAnchor);
          baseIds[jsonPtr] = innerBaseId;
          function addRef(ref) {
            const _resolve = this.opts.uriResolver.resolve;
            ref = normalizeId(innerBaseId ? _resolve(innerBaseId, ref) : ref);
            if (schemaRefs.has(ref))
              throw ambiguos(ref);
            schemaRefs.add(ref);
            let schOrRef = this.refs[ref];
            if (typeof schOrRef == "string")
              schOrRef = this.refs[schOrRef];
            if (typeof schOrRef == "object") {
              checkAmbiguosRef(sch, schOrRef.schema, ref);
            } else if (ref !== normalizeId(fullPath)) {
              if (ref[0] === "#") {
                checkAmbiguosRef(sch, localRefs[ref], ref);
                localRefs[ref] = sch;
              } else {
                this.refs[ref] = fullPath;
              }
            }
            return ref;
          }
          function addAnchor(anchor) {
            if (typeof anchor == "string") {
              if (!ANCHOR.test(anchor))
                throw new Error(`invalid anchor "${anchor}"`);
              addRef.call(this, `#${anchor}`);
            }
          }
        });
        return localRefs;
        function checkAmbiguosRef(sch1, sch2, ref) {
          if (sch2 !== void 0 && !equal(sch1, sch2))
            throw ambiguos(ref);
        }
        function ambiguos(ref) {
          return new Error(`reference "${ref}" resolves to more than one schema`);
        }
      }
      exports.getSchemaRefs = getSchemaRefs;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/index.js
  var require_validate = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/validate/index.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.getData = exports.KeywordCxt = exports.validateFunctionCode = void 0;
      var boolSchema_1 = require_boolSchema();
      var dataType_1 = require_dataType();
      var applicability_1 = require_applicability();
      var dataType_2 = require_dataType();
      var defaults_1 = require_defaults();
      var keyword_1 = require_keyword();
      var subschema_1 = require_subschema();
      var codegen_1 = require_codegen();
      var names_1 = require_names();
      var resolve_1 = require_resolve();
      var util_1 = require_util();
      var errors_1 = require_errors();
      function validateFunctionCode(it) {
        if (isSchemaObj(it)) {
          checkKeywords(it);
          if (schemaCxtHasRules(it)) {
            topSchemaObjCode(it);
            return;
          }
        }
        validateFunction(it, () => (0, boolSchema_1.topBoolOrEmptySchema)(it));
      }
      exports.validateFunctionCode = validateFunctionCode;
      function validateFunction({ gen, validateName, schema: schema4, schemaEnv, opts }, body) {
        if (opts.code.es5) {
          gen.func(validateName, (0, codegen_1._)`${names_1.default.data}, ${names_1.default.valCxt}`, schemaEnv.$async, () => {
            gen.code((0, codegen_1._)`"use strict"; ${funcSourceUrl(schema4, opts)}`);
            destructureValCxtES5(gen, opts);
            gen.code(body);
          });
        } else {
          gen.func(validateName, (0, codegen_1._)`${names_1.default.data}, ${destructureValCxt(opts)}`, schemaEnv.$async, () => gen.code(funcSourceUrl(schema4, opts)).code(body));
        }
      }
      function destructureValCxt(opts) {
        return (0, codegen_1._)`{${names_1.default.instancePath}="", ${names_1.default.parentData}, ${names_1.default.parentDataProperty}, ${names_1.default.rootData}=${names_1.default.data}${opts.dynamicRef ? (0, codegen_1._)`, ${names_1.default.dynamicAnchors}={}` : codegen_1.nil}}={}`;
      }
      function destructureValCxtES5(gen, opts) {
        gen.if(names_1.default.valCxt, () => {
          gen.var(names_1.default.instancePath, (0, codegen_1._)`${names_1.default.valCxt}.${names_1.default.instancePath}`);
          gen.var(names_1.default.parentData, (0, codegen_1._)`${names_1.default.valCxt}.${names_1.default.parentData}`);
          gen.var(names_1.default.parentDataProperty, (0, codegen_1._)`${names_1.default.valCxt}.${names_1.default.parentDataProperty}`);
          gen.var(names_1.default.rootData, (0, codegen_1._)`${names_1.default.valCxt}.${names_1.default.rootData}`);
          if (opts.dynamicRef)
            gen.var(names_1.default.dynamicAnchors, (0, codegen_1._)`${names_1.default.valCxt}.${names_1.default.dynamicAnchors}`);
        }, () => {
          gen.var(names_1.default.instancePath, (0, codegen_1._)`""`);
          gen.var(names_1.default.parentData, (0, codegen_1._)`undefined`);
          gen.var(names_1.default.parentDataProperty, (0, codegen_1._)`undefined`);
          gen.var(names_1.default.rootData, names_1.default.data);
          if (opts.dynamicRef)
            gen.var(names_1.default.dynamicAnchors, (0, codegen_1._)`{}`);
        });
      }
      function topSchemaObjCode(it) {
        const { schema: schema4, opts, gen } = it;
        validateFunction(it, () => {
          if (opts.$comment && schema4.$comment)
            commentKeyword(it);
          checkNoDefault(it);
          gen.let(names_1.default.vErrors, null);
          gen.let(names_1.default.errors, 0);
          if (opts.unevaluated)
            resetEvaluated(it);
          typeAndKeywords(it);
          returnResults(it);
        });
        return;
      }
      function resetEvaluated(it) {
        const { gen, validateName } = it;
        it.evaluated = gen.const("evaluated", (0, codegen_1._)`${validateName}.evaluated`);
        gen.if((0, codegen_1._)`${it.evaluated}.dynamicProps`, () => gen.assign((0, codegen_1._)`${it.evaluated}.props`, (0, codegen_1._)`undefined`));
        gen.if((0, codegen_1._)`${it.evaluated}.dynamicItems`, () => gen.assign((0, codegen_1._)`${it.evaluated}.items`, (0, codegen_1._)`undefined`));
      }
      function funcSourceUrl(schema4, opts) {
        const schId = typeof schema4 == "object" && schema4[opts.schemaId];
        return schId && (opts.code.source || opts.code.process) ? (0, codegen_1._)`/*# sourceURL=${schId} */` : codegen_1.nil;
      }
      function subschemaCode(it, valid) {
        if (isSchemaObj(it)) {
          checkKeywords(it);
          if (schemaCxtHasRules(it)) {
            subSchemaObjCode(it, valid);
            return;
          }
        }
        (0, boolSchema_1.boolOrEmptySchema)(it, valid);
      }
      function schemaCxtHasRules({ schema: schema4, self }) {
        if (typeof schema4 == "boolean")
          return !schema4;
        for (const key in schema4)
          if (self.RULES.all[key])
            return true;
        return false;
      }
      function isSchemaObj(it) {
        return typeof it.schema != "boolean";
      }
      function subSchemaObjCode(it, valid) {
        const { schema: schema4, gen, opts } = it;
        if (opts.$comment && schema4.$comment)
          commentKeyword(it);
        updateContext(it);
        checkAsyncSchema(it);
        const errsCount = gen.const("_errs", names_1.default.errors);
        typeAndKeywords(it, errsCount);
        gen.var(valid, (0, codegen_1._)`${errsCount} === ${names_1.default.errors}`);
      }
      function checkKeywords(it) {
        (0, util_1.checkUnknownRules)(it);
        checkRefsAndKeywords(it);
      }
      function typeAndKeywords(it, errsCount) {
        if (it.opts.jtd)
          return schemaKeywords(it, [], false, errsCount);
        const types = (0, dataType_1.getSchemaTypes)(it.schema);
        const checkedTypes = (0, dataType_1.coerceAndCheckDataType)(it, types);
        schemaKeywords(it, types, !checkedTypes, errsCount);
      }
      function checkRefsAndKeywords(it) {
        const { schema: schema4, errSchemaPath, opts, self } = it;
        if (schema4.$ref && opts.ignoreKeywordsWithRef && (0, util_1.schemaHasRulesButRef)(schema4, self.RULES)) {
          self.logger.warn(`$ref: keywords ignored in schema at path "${errSchemaPath}"`);
        }
      }
      function checkNoDefault(it) {
        const { schema: schema4, opts } = it;
        if (schema4.default !== void 0 && opts.useDefaults && opts.strictSchema) {
          (0, util_1.checkStrictMode)(it, "default is ignored in the schema root");
        }
      }
      function updateContext(it) {
        const schId = it.schema[it.opts.schemaId];
        if (schId)
          it.baseId = (0, resolve_1.resolveUrl)(it.opts.uriResolver, it.baseId, schId);
      }
      function checkAsyncSchema(it) {
        if (it.schema.$async && !it.schemaEnv.$async)
          throw new Error("async schema in sync schema");
      }
      function commentKeyword({ gen, schemaEnv, schema: schema4, errSchemaPath, opts }) {
        const msg = schema4.$comment;
        if (opts.$comment === true) {
          gen.code((0, codegen_1._)`${names_1.default.self}.logger.log(${msg})`);
        } else if (typeof opts.$comment == "function") {
          const schemaPath = (0, codegen_1.str)`${errSchemaPath}/$comment`;
          const rootName = gen.scopeValue("root", { ref: schemaEnv.root });
          gen.code((0, codegen_1._)`${names_1.default.self}.opts.$comment(${msg}, ${schemaPath}, ${rootName}.schema)`);
        }
      }
      function returnResults(it) {
        const { gen, schemaEnv, validateName, ValidationError, opts } = it;
        if (schemaEnv.$async) {
          gen.if((0, codegen_1._)`${names_1.default.errors} === 0`, () => gen.return(names_1.default.data), () => gen.throw((0, codegen_1._)`new ${ValidationError}(${names_1.default.vErrors})`));
        } else {
          gen.assign((0, codegen_1._)`${validateName}.errors`, names_1.default.vErrors);
          if (opts.unevaluated)
            assignEvaluated(it);
          gen.return((0, codegen_1._)`${names_1.default.errors} === 0`);
        }
      }
      function assignEvaluated({ gen, evaluated, props, items }) {
        if (props instanceof codegen_1.Name)
          gen.assign((0, codegen_1._)`${evaluated}.props`, props);
        if (items instanceof codegen_1.Name)
          gen.assign((0, codegen_1._)`${evaluated}.items`, items);
      }
      function schemaKeywords(it, types, typeErrors, errsCount) {
        const { gen, schema: schema4, data, allErrors, opts, self } = it;
        const { RULES } = self;
        if (schema4.$ref && (opts.ignoreKeywordsWithRef || !(0, util_1.schemaHasRulesButRef)(schema4, RULES))) {
          gen.block(() => keywordCode(it, "$ref", RULES.all.$ref.definition));
          return;
        }
        if (!opts.jtd)
          checkStrictTypes(it, types);
        gen.block(() => {
          for (const group of RULES.rules)
            groupKeywords(group);
          groupKeywords(RULES.post);
        });
        function groupKeywords(group) {
          if (!(0, applicability_1.shouldUseGroup)(schema4, group))
            return;
          if (group.type) {
            gen.if((0, dataType_2.checkDataType)(group.type, data, opts.strictNumbers));
            iterateKeywords(it, group);
            if (types.length === 1 && types[0] === group.type && typeErrors) {
              gen.else();
              (0, dataType_2.reportTypeError)(it);
            }
            gen.endIf();
          } else {
            iterateKeywords(it, group);
          }
          if (!allErrors)
            gen.if((0, codegen_1._)`${names_1.default.errors} === ${errsCount || 0}`);
        }
      }
      function iterateKeywords(it, group) {
        const { gen, schema: schema4, opts: { useDefaults } } = it;
        if (useDefaults)
          (0, defaults_1.assignDefaults)(it, group.type);
        gen.block(() => {
          for (const rule of group.rules) {
            if ((0, applicability_1.shouldUseRule)(schema4, rule)) {
              keywordCode(it, rule.keyword, rule.definition, group.type);
            }
          }
        });
      }
      function checkStrictTypes(it, types) {
        if (it.schemaEnv.meta || !it.opts.strictTypes)
          return;
        checkContextTypes(it, types);
        if (!it.opts.allowUnionTypes)
          checkMultipleTypes(it, types);
        checkKeywordTypes(it, it.dataTypes);
      }
      function checkContextTypes(it, types) {
        if (!types.length)
          return;
        if (!it.dataTypes.length) {
          it.dataTypes = types;
          return;
        }
        types.forEach((t) => {
          if (!includesType(it.dataTypes, t)) {
            strictTypesError(it, `type "${t}" not allowed by context "${it.dataTypes.join(",")}"`);
          }
        });
        narrowSchemaTypes(it, types);
      }
      function checkMultipleTypes(it, ts) {
        if (ts.length > 1 && !(ts.length === 2 && ts.includes("null"))) {
          strictTypesError(it, "use allowUnionTypes to allow union type keyword");
        }
      }
      function checkKeywordTypes(it, ts) {
        const rules = it.self.RULES.all;
        for (const keyword in rules) {
          const rule = rules[keyword];
          if (typeof rule == "object" && (0, applicability_1.shouldUseRule)(it.schema, rule)) {
            const { type } = rule.definition;
            if (type.length && !type.some((t) => hasApplicableType(ts, t))) {
              strictTypesError(it, `missing type "${type.join(",")}" for keyword "${keyword}"`);
            }
          }
        }
      }
      function hasApplicableType(schTs, kwdT) {
        return schTs.includes(kwdT) || kwdT === "number" && schTs.includes("integer");
      }
      function includesType(ts, t) {
        return ts.includes(t) || t === "integer" && ts.includes("number");
      }
      function narrowSchemaTypes(it, withTypes) {
        const ts = [];
        for (const t of it.dataTypes) {
          if (includesType(withTypes, t))
            ts.push(t);
          else if (withTypes.includes("integer") && t === "number")
            ts.push("integer");
        }
        it.dataTypes = ts;
      }
      function strictTypesError(it, msg) {
        const schemaPath = it.schemaEnv.baseId + it.errSchemaPath;
        msg += ` at "${schemaPath}" (strictTypes)`;
        (0, util_1.checkStrictMode)(it, msg, it.opts.strictTypes);
      }
      var KeywordCxt = class {
        constructor(it, def, keyword) {
          (0, keyword_1.validateKeywordUsage)(it, def, keyword);
          this.gen = it.gen;
          this.allErrors = it.allErrors;
          this.keyword = keyword;
          this.data = it.data;
          this.schema = it.schema[keyword];
          this.$data = def.$data && it.opts.$data && this.schema && this.schema.$data;
          this.schemaValue = (0, util_1.schemaRefOrVal)(it, this.schema, keyword, this.$data);
          this.schemaType = def.schemaType;
          this.parentSchema = it.schema;
          this.params = {};
          this.it = it;
          this.def = def;
          if (this.$data) {
            this.schemaCode = it.gen.const("vSchema", getData(this.$data, it));
          } else {
            this.schemaCode = this.schemaValue;
            if (!(0, keyword_1.validSchemaType)(this.schema, def.schemaType, def.allowUndefined)) {
              throw new Error(`${keyword} value must be ${JSON.stringify(def.schemaType)}`);
            }
          }
          if ("code" in def ? def.trackErrors : def.errors !== false) {
            this.errsCount = it.gen.const("_errs", names_1.default.errors);
          }
        }
        result(condition, successAction, failAction) {
          this.failResult((0, codegen_1.not)(condition), successAction, failAction);
        }
        failResult(condition, successAction, failAction) {
          this.gen.if(condition);
          if (failAction)
            failAction();
          else
            this.error();
          if (successAction) {
            this.gen.else();
            successAction();
            if (this.allErrors)
              this.gen.endIf();
          } else {
            if (this.allErrors)
              this.gen.endIf();
            else
              this.gen.else();
          }
        }
        pass(condition, failAction) {
          this.failResult((0, codegen_1.not)(condition), void 0, failAction);
        }
        fail(condition) {
          if (condition === void 0) {
            this.error();
            if (!this.allErrors)
              this.gen.if(false);
            return;
          }
          this.gen.if(condition);
          this.error();
          if (this.allErrors)
            this.gen.endIf();
          else
            this.gen.else();
        }
        fail$data(condition) {
          if (!this.$data)
            return this.fail(condition);
          const { schemaCode } = this;
          this.fail((0, codegen_1._)`${schemaCode} !== undefined && (${(0, codegen_1.or)(this.invalid$data(), condition)})`);
        }
        error(append, errorParams, errorPaths) {
          if (errorParams) {
            this.setParams(errorParams);
            this._error(append, errorPaths);
            this.setParams({});
            return;
          }
          this._error(append, errorPaths);
        }
        _error(append, errorPaths) {
          ;
          (append ? errors_1.reportExtraError : errors_1.reportError)(this, this.def.error, errorPaths);
        }
        $dataError() {
          (0, errors_1.reportError)(this, this.def.$dataError || errors_1.keyword$DataError);
        }
        reset() {
          if (this.errsCount === void 0)
            throw new Error('add "trackErrors" to keyword definition');
          (0, errors_1.resetErrorsCount)(this.gen, this.errsCount);
        }
        ok(cond) {
          if (!this.allErrors)
            this.gen.if(cond);
        }
        setParams(obj, assign) {
          if (assign)
            Object.assign(this.params, obj);
          else
            this.params = obj;
        }
        block$data(valid, codeBlock, $dataValid = codegen_1.nil) {
          this.gen.block(() => {
            this.check$data(valid, $dataValid);
            codeBlock();
          });
        }
        check$data(valid = codegen_1.nil, $dataValid = codegen_1.nil) {
          if (!this.$data)
            return;
          const { gen, schemaCode, schemaType, def } = this;
          gen.if((0, codegen_1.or)((0, codegen_1._)`${schemaCode} === undefined`, $dataValid));
          if (valid !== codegen_1.nil)
            gen.assign(valid, true);
          if (schemaType.length || def.validateSchema) {
            gen.elseIf(this.invalid$data());
            this.$dataError();
            if (valid !== codegen_1.nil)
              gen.assign(valid, false);
          }
          gen.else();
        }
        invalid$data() {
          const { gen, schemaCode, schemaType, def, it } = this;
          return (0, codegen_1.or)(wrong$DataType(), invalid$DataSchema());
          function wrong$DataType() {
            if (schemaType.length) {
              if (!(schemaCode instanceof codegen_1.Name))
                throw new Error("ajv implementation error");
              const st = Array.isArray(schemaType) ? schemaType : [schemaType];
              return (0, codegen_1._)`${(0, dataType_2.checkDataTypes)(st, schemaCode, it.opts.strictNumbers, dataType_2.DataType.Wrong)}`;
            }
            return codegen_1.nil;
          }
          function invalid$DataSchema() {
            if (def.validateSchema) {
              const validateSchemaRef = gen.scopeValue("validate$data", { ref: def.validateSchema });
              return (0, codegen_1._)`!${validateSchemaRef}(${schemaCode})`;
            }
            return codegen_1.nil;
          }
        }
        subschema(appl, valid) {
          const subschema = (0, subschema_1.getSubschema)(this.it, appl);
          (0, subschema_1.extendSubschemaData)(subschema, this.it, appl);
          (0, subschema_1.extendSubschemaMode)(subschema, appl);
          const nextContext = { ...this.it, ...subschema, items: void 0, props: void 0 };
          subschemaCode(nextContext, valid);
          return nextContext;
        }
        mergeEvaluated(schemaCxt, toName) {
          const { it, gen } = this;
          if (!it.opts.unevaluated)
            return;
          if (it.props !== true && schemaCxt.props !== void 0) {
            it.props = util_1.mergeEvaluated.props(gen, schemaCxt.props, it.props, toName);
          }
          if (it.items !== true && schemaCxt.items !== void 0) {
            it.items = util_1.mergeEvaluated.items(gen, schemaCxt.items, it.items, toName);
          }
        }
        mergeValidEvaluated(schemaCxt, valid) {
          const { it, gen } = this;
          if (it.opts.unevaluated && (it.props !== true || it.items !== true)) {
            gen.if(valid, () => this.mergeEvaluated(schemaCxt, codegen_1.Name));
            return true;
          }
        }
      };
      exports.KeywordCxt = KeywordCxt;
      function keywordCode(it, keyword, def, ruleType) {
        const cxt = new KeywordCxt(it, def, keyword);
        if ("code" in def) {
          def.code(cxt, ruleType);
        } else if (cxt.$data && def.validate) {
          (0, keyword_1.funcKeywordCode)(cxt, def);
        } else if ("macro" in def) {
          (0, keyword_1.macroKeywordCode)(cxt, def);
        } else if (def.compile || def.validate) {
          (0, keyword_1.funcKeywordCode)(cxt, def);
        }
      }
      var JSON_POINTER = /^\/(?:[^~]|~0|~1)*$/;
      var RELATIVE_JSON_POINTER = /^([0-9]+)(#|\/(?:[^~]|~0|~1)*)?$/;
      function getData($data, { dataLevel, dataNames, dataPathArr }) {
        let jsonPointer;
        let data;
        if ($data === "")
          return names_1.default.rootData;
        if ($data[0] === "/") {
          if (!JSON_POINTER.test($data))
            throw new Error(`Invalid JSON-pointer: ${$data}`);
          jsonPointer = $data;
          data = names_1.default.rootData;
        } else {
          const matches = RELATIVE_JSON_POINTER.exec($data);
          if (!matches)
            throw new Error(`Invalid JSON-pointer: ${$data}`);
          const up = +matches[1];
          jsonPointer = matches[2];
          if (jsonPointer === "#") {
            if (up >= dataLevel)
              throw new Error(errorMsg("property/index", up));
            return dataPathArr[dataLevel - up];
          }
          if (up > dataLevel)
            throw new Error(errorMsg("data", up));
          data = dataNames[dataLevel - up];
          if (!jsonPointer)
            return data;
        }
        let expr = data;
        const segments = jsonPointer.split("/");
        for (const segment of segments) {
          if (segment) {
            data = (0, codegen_1._)`${data}${(0, codegen_1.getProperty)((0, util_1.unescapeJsonPointer)(segment))}`;
            expr = (0, codegen_1._)`${expr} && ${data}`;
          }
        }
        return expr;
        function errorMsg(pointerType, up) {
          return `Cannot access ${pointerType} ${up} levels up, current level is ${dataLevel}`;
        }
      }
      exports.getData = getData;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/runtime/validation_error.js
  var require_validation_error = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/runtime/validation_error.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var ValidationError = class extends Error {
        constructor(errors) {
          super("validation failed");
          this.errors = errors;
          this.ajv = this.validation = true;
        }
      };
      exports.default = ValidationError;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/ref_error.js
  var require_ref_error = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/ref_error.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var resolve_1 = require_resolve();
      var MissingRefError = class extends Error {
        constructor(resolver, baseId, ref, msg) {
          super(msg || `can't resolve reference ${ref} from id ${baseId}`);
          this.missingRef = (0, resolve_1.resolveUrl)(resolver, baseId, ref);
          this.missingSchema = (0, resolve_1.normalizeId)((0, resolve_1.getFullPath)(resolver, this.missingRef));
        }
      };
      exports.default = MissingRefError;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/index.js
  var require_compile = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/compile/index.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.resolveSchema = exports.getCompilingSchema = exports.resolveRef = exports.compileSchema = exports.SchemaEnv = void 0;
      var codegen_1 = require_codegen();
      var validation_error_1 = require_validation_error();
      var names_1 = require_names();
      var resolve_1 = require_resolve();
      var util_1 = require_util();
      var validate_1 = require_validate();
      var SchemaEnv = class {
        constructor(env) {
          var _a;
          this.refs = {};
          this.dynamicAnchors = {};
          let schema4;
          if (typeof env.schema == "object")
            schema4 = env.schema;
          this.schema = env.schema;
          this.schemaId = env.schemaId;
          this.root = env.root || this;
          this.baseId = (_a = env.baseId) !== null && _a !== void 0 ? _a : (0, resolve_1.normalizeId)(schema4 === null || schema4 === void 0 ? void 0 : schema4[env.schemaId || "$id"]);
          this.schemaPath = env.schemaPath;
          this.localRefs = env.localRefs;
          this.meta = env.meta;
          this.$async = schema4 === null || schema4 === void 0 ? void 0 : schema4.$async;
          this.refs = {};
        }
      };
      exports.SchemaEnv = SchemaEnv;
      function compileSchema(sch) {
        const _sch = getCompilingSchema.call(this, sch);
        if (_sch)
          return _sch;
        const rootId = (0, resolve_1.getFullPath)(this.opts.uriResolver, sch.root.baseId);
        const { es5, lines } = this.opts.code;
        const { ownProperties } = this.opts;
        const gen = new codegen_1.CodeGen(this.scope, { es5, lines, ownProperties });
        let _ValidationError;
        if (sch.$async) {
          _ValidationError = gen.scopeValue("Error", {
            ref: validation_error_1.default,
            code: (0, codegen_1._)`require("ajv/dist/runtime/validation_error").default`
          });
        }
        const validateName = gen.scopeName("validate");
        sch.validateName = validateName;
        const schemaCxt = {
          gen,
          allErrors: this.opts.allErrors,
          data: names_1.default.data,
          parentData: names_1.default.parentData,
          parentDataProperty: names_1.default.parentDataProperty,
          dataNames: [names_1.default.data],
          dataPathArr: [codegen_1.nil],
          // TODO can its length be used as dataLevel if nil is removed?
          dataLevel: 0,
          dataTypes: [],
          definedProperties: /* @__PURE__ */ new Set(),
          topSchemaRef: gen.scopeValue("schema", this.opts.code.source === true ? { ref: sch.schema, code: (0, codegen_1.stringify)(sch.schema) } : { ref: sch.schema }),
          validateName,
          ValidationError: _ValidationError,
          schema: sch.schema,
          schemaEnv: sch,
          rootId,
          baseId: sch.baseId || rootId,
          schemaPath: codegen_1.nil,
          errSchemaPath: sch.schemaPath || (this.opts.jtd ? "" : "#"),
          errorPath: (0, codegen_1._)`""`,
          opts: this.opts,
          self: this
        };
        let sourceCode;
        try {
          this._compilations.add(sch);
          (0, validate_1.validateFunctionCode)(schemaCxt);
          gen.optimize(this.opts.code.optimize);
          const validateCode = gen.toString();
          sourceCode = `${gen.scopeRefs(names_1.default.scope)}return ${validateCode}`;
          if (this.opts.code.process)
            sourceCode = this.opts.code.process(sourceCode, sch);
          const makeValidate = new Function(`${names_1.default.self}`, `${names_1.default.scope}`, sourceCode);
          const validate = makeValidate(this, this.scope.get());
          this.scope.value(validateName, { ref: validate });
          validate.errors = null;
          validate.schema = sch.schema;
          validate.schemaEnv = sch;
          if (sch.$async)
            validate.$async = true;
          if (this.opts.code.source === true) {
            validate.source = { validateName, validateCode, scopeValues: gen._values };
          }
          if (this.opts.unevaluated) {
            const { props, items } = schemaCxt;
            validate.evaluated = {
              props: props instanceof codegen_1.Name ? void 0 : props,
              items: items instanceof codegen_1.Name ? void 0 : items,
              dynamicProps: props instanceof codegen_1.Name,
              dynamicItems: items instanceof codegen_1.Name
            };
            if (validate.source)
              validate.source.evaluated = (0, codegen_1.stringify)(validate.evaluated);
          }
          sch.validate = validate;
          return sch;
        } catch (e) {
          delete sch.validate;
          delete sch.validateName;
          if (sourceCode)
            this.logger.error("Error compiling schema, function code:", sourceCode);
          throw e;
        } finally {
          this._compilations.delete(sch);
        }
      }
      exports.compileSchema = compileSchema;
      function resolveRef(root, baseId, ref) {
        var _a;
        ref = (0, resolve_1.resolveUrl)(this.opts.uriResolver, baseId, ref);
        const schOrFunc = root.refs[ref];
        if (schOrFunc)
          return schOrFunc;
        let _sch = resolve2.call(this, root, ref);
        if (_sch === void 0) {
          const schema4 = (_a = root.localRefs) === null || _a === void 0 ? void 0 : _a[ref];
          const { schemaId } = this.opts;
          if (schema4)
            _sch = new SchemaEnv({ schema: schema4, schemaId, root, baseId });
        }
        if (_sch === void 0)
          return;
        return root.refs[ref] = inlineOrCompile.call(this, _sch);
      }
      exports.resolveRef = resolveRef;
      function inlineOrCompile(sch) {
        if ((0, resolve_1.inlineRef)(sch.schema, this.opts.inlineRefs))
          return sch.schema;
        return sch.validate ? sch : compileSchema.call(this, sch);
      }
      function getCompilingSchema(schEnv) {
        for (const sch of this._compilations) {
          if (sameSchemaEnv(sch, schEnv))
            return sch;
        }
      }
      exports.getCompilingSchema = getCompilingSchema;
      function sameSchemaEnv(s1, s2) {
        return s1.schema === s2.schema && s1.root === s2.root && s1.baseId === s2.baseId;
      }
      function resolve2(root, ref) {
        let sch;
        while (typeof (sch = this.refs[ref]) == "string")
          ref = sch;
        return sch || this.schemas[ref] || resolveSchema.call(this, root, ref);
      }
      function resolveSchema(root, ref) {
        const p = this.opts.uriResolver.parse(ref);
        const refPath = (0, resolve_1._getFullPath)(this.opts.uriResolver, p);
        let baseId = (0, resolve_1.getFullPath)(this.opts.uriResolver, root.baseId, void 0);
        if (Object.keys(root.schema).length > 0 && refPath === baseId) {
          return getJsonPointer.call(this, p, root);
        }
        const id = (0, resolve_1.normalizeId)(refPath);
        const schOrRef = this.refs[id] || this.schemas[id];
        if (typeof schOrRef == "string") {
          const sch = resolveSchema.call(this, root, schOrRef);
          if (typeof (sch === null || sch === void 0 ? void 0 : sch.schema) !== "object")
            return;
          return getJsonPointer.call(this, p, sch);
        }
        if (typeof (schOrRef === null || schOrRef === void 0 ? void 0 : schOrRef.schema) !== "object")
          return;
        if (!schOrRef.validate)
          compileSchema.call(this, schOrRef);
        if (id === (0, resolve_1.normalizeId)(ref)) {
          const { schema: schema4 } = schOrRef;
          const { schemaId } = this.opts;
          const schId = schema4[schemaId];
          if (schId)
            baseId = (0, resolve_1.resolveUrl)(this.opts.uriResolver, baseId, schId);
          return new SchemaEnv({ schema: schema4, schemaId, root, baseId });
        }
        return getJsonPointer.call(this, p, schOrRef);
      }
      exports.resolveSchema = resolveSchema;
      var PREVENT_SCOPE_CHANGE = /* @__PURE__ */ new Set([
        "properties",
        "patternProperties",
        "enum",
        "dependencies",
        "definitions"
      ]);
      function getJsonPointer(parsedRef, { baseId, schema: schema4, root }) {
        var _a;
        if (((_a = parsedRef.fragment) === null || _a === void 0 ? void 0 : _a[0]) !== "/")
          return;
        for (const part of parsedRef.fragment.slice(1).split("/")) {
          if (typeof schema4 === "boolean")
            return;
          const partSchema = schema4[(0, util_1.unescapeFragment)(part)];
          if (partSchema === void 0)
            return;
          schema4 = partSchema;
          const schId = typeof schema4 === "object" && schema4[this.opts.schemaId];
          if (!PREVENT_SCOPE_CHANGE.has(part) && schId) {
            baseId = (0, resolve_1.resolveUrl)(this.opts.uriResolver, baseId, schId);
          }
        }
        let env;
        if (typeof schema4 != "boolean" && schema4.$ref && !(0, util_1.schemaHasRulesButRef)(schema4, this.RULES)) {
          const $ref = (0, resolve_1.resolveUrl)(this.opts.uriResolver, baseId, schema4.$ref);
          env = resolveSchema.call(this, root, $ref);
        }
        const { schemaId } = this.opts;
        env = env || new SchemaEnv({ schema: schema4, schemaId, root, baseId });
        if (env.schema !== env.root.schema)
          return env;
        return void 0;
      }
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/refs/data.json
  var require_data = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/refs/data.json"(exports, module) {
      module.exports = {
        $id: "https://raw.githubusercontent.com/ajv-validator/ajv/master/lib/refs/data.json#",
        description: "Meta-schema for $data reference (JSON AnySchema extension proposal)",
        type: "object",
        required: ["$data"],
        properties: {
          $data: {
            type: "string",
            anyOf: [{ format: "relative-json-pointer" }, { format: "json-pointer" }]
          }
        },
        additionalProperties: false
      };
    }
  });

  // redprompt/node_modules/.pnpm/fast-uri@3.1.9/node_modules/fast-uri/lib/utils.js
  var require_utils = __commonJS({
    "redprompt/node_modules/.pnpm/fast-uri@3.1.9/node_modules/fast-uri/lib/utils.js"(exports, module) {
      "use strict";
      var isUUID = RegExp.prototype.test.bind(/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/iu);
      var isIPv4 = RegExp.prototype.test.bind(/^(?:(?:25[0-5]|2[0-4]\d|1\d{2}|[1-9]\d|\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d{2}|[1-9]\d|\d)$/u);
      var isPort = RegExp.prototype.test.bind(/^\d*$/u);
      var isHexPair = RegExp.prototype.test.bind(/^[\da-f]{2}$/iu);
      var isUnreserved = RegExp.prototype.test.bind(/^[\da-z\-._~]$/iu);
      var isPathCharacter = RegExp.prototype.test.bind(/^[A-Za-z0-9\-._~!$&'()*+,;=:@/]$/u);
      var isQueryFragmentCharacter = RegExp.prototype.test.bind(/^[A-Za-z0-9\-._~!$&'()*+,;=:@/?]$/u);
      var isUserinfoCharacter = RegExp.prototype.test.bind(/^[A-Za-z0-9\-._~!$&'()*+,;=:]$/u);
      var BYTE_HEX = new Array(256);
      {
        const HEX_DIGITS = "0123456789ABCDEF";
        for (let i = 0; i < 256; i++) {
          BYTE_HEX[i] = "%" + HEX_DIGITS[i >> 4] + HEX_DIGITS[i & 15];
        }
      }
      function percentEncodeNonAscii(cp) {
        if (cp < 2048) {
          return BYTE_HEX[192 | cp >> 6] + BYTE_HEX[128 | cp & 63];
        }
        if (cp < 65536) {
          return BYTE_HEX[224 | cp >> 12] + BYTE_HEX[128 | cp >> 6 & 63] + BYTE_HEX[128 | cp & 63];
        }
        return BYTE_HEX[240 | cp >> 18] + BYTE_HEX[128 | cp >> 12 & 63] + BYTE_HEX[128 | cp >> 6 & 63] + BYTE_HEX[128 | cp & 63];
      }
      function stringArrayToHexStripped(input) {
        let acc = "";
        let code = 0;
        let i = 0;
        for (i = 0; i < input.length; i++) {
          code = input[i].charCodeAt(0);
          if (code === 48) {
            continue;
          }
          if (!(code >= 48 && code <= 57 || code >= 65 && code <= 70 || code >= 97 && code <= 102)) {
            return "";
          }
          acc += input[i];
          break;
        }
        for (i += 1; i < input.length; i++) {
          code = input[i].charCodeAt(0);
          if (!(code >= 48 && code <= 57 || code >= 65 && code <= 70 || code >= 97 && code <= 102)) {
            return "";
          }
          acc += input[i];
        }
        return acc;
      }
      var isHextet = RegExp.prototype.test.bind(/^[\dA-Fa-f]{1,4}$/);
      var isIPvFuture = RegExp.prototype.test.bind(/^[vV][\dA-Fa-f]+\.[A-Za-z\d\-._~!$&'()*+,;=:]+$/);
      var isZoneCharacter = RegExp.prototype.test.bind(/^[A-Za-z\d\-._~]$/);
      var nonSimpleDomain = RegExp.prototype.test.bind(/[^!"$&'()*+,\-.;=_`a-z{}~]/u);
      function isZoneIdentifier(zone) {
        if (zone.length === 0) return false;
        for (let i = 0; i < zone.length; i++) {
          if (isZoneCharacter(zone[i])) continue;
          if (zone[i] === "%" && i + 2 < zone.length && isHexPair(zone.slice(i + 1, i + 3))) {
            i += 2;
            continue;
          }
          return false;
        }
        return true;
      }
      function compressIPv6ZeroRun(hextets) {
        let bestStart = -1;
        let bestLength = 0;
        let runStart = -1;
        let runLength = 0;
        for (let i = 0; i < hextets.length; i++) {
          if (hextets[i] === "0") {
            if (runStart === -1) runStart = i;
            runLength++;
            if (runLength > bestLength) {
              bestLength = runLength;
              bestStart = runStart;
            }
          } else {
            runStart = -1;
            runLength = 0;
          }
        }
        if (bestLength < 2) return hextets.join(":");
        const head = hextets.slice(0, bestStart).join(":");
        const tail = hextets.slice(bestStart + bestLength).join(":");
        return head + "::" + tail;
      }
      function normalizeIPv6Address(input) {
        const compression = input.indexOf("::");
        if (compression !== -1 && input.indexOf("::", compression + 1) !== -1) return void 0;
        const left = compression === -1 ? input.split(":") : input.slice(0, compression).split(":");
        const right = compression === -1 ? [] : input.slice(compression + 2).split(":");
        if (compression !== -1) {
          if (left.length === 1 && left[0] === "") left.length = 0;
          if (right.length === 1 && right[0] === "") right.length = 0;
        }
        const parts = left.concat(right);
        let hextetCount = 0;
        for (let i = 0; i < parts.length; i++) {
          const part = parts[i];
          if (part === "") return void 0;
          if (part.indexOf(".") !== -1) {
            if (i !== parts.length - 1 || compression !== -1 && right.length === 0 || !isIPv4(part)) return void 0;
            hextetCount += 2;
            continue;
          }
          if (!isHextet(part)) return void 0;
          parts[i] = parseInt(part, 16).toString(16);
          hextetCount++;
        }
        if (compression === -1) {
          if (hextetCount !== 8) return void 0;
          return compressIPv6ZeroRun(parts);
        }
        if (hextetCount >= 8) return void 0;
        const expanded = parts.slice(0, left.length);
        for (let i = hextetCount; i < 8; i++) expanded.push("0");
        for (let i = left.length; i < parts.length; i++) expanded.push(parts[i]);
        return compressIPv6ZeroRun(expanded);
      }
      function normalizeIPv6(host) {
        const bracketed = host[0] === "[" && host[host.length - 1] === "]";
        const hasBracket = host[0] === "[" || host[host.length - 1] === "]";
        if (hasBracket && !bracketed) return { host, isIPV6: false, error: true };
        let input = bracketed ? host.slice(1, -1) : host;
        if (bracketed && isIPvFuture(input)) {
          input = input.toLowerCase();
          return { host: `[${input}]`, escapedHost: input, isIPV6: false, isIPVFuture: true };
        }
        if (findToken(input, ":") < 2) {
          return { host, isIPV6: false, error: bracketed };
        }
        let zoneIdentifier = "";
        const zoneSeparator = input.indexOf("%");
        if (zoneSeparator !== -1) {
          const separatorLength = input.slice(zoneSeparator, zoneSeparator + 3).toLowerCase() === "%25" ? 3 : 1;
          zoneIdentifier = input.slice(zoneSeparator + separatorLength);
          if (!isZoneIdentifier(zoneIdentifier)) return { host, isIPV6: false, error: true };
          input = input.slice(0, zoneSeparator);
        }
        const address = normalizeIPv6Address(input);
        if (address === void 0) return { host, isIPV6: false, error: true };
        return {
          host: address + (zoneIdentifier ? "%" + zoneIdentifier : ""),
          escapedHost: address + (zoneIdentifier ? "%25" + zoneIdentifier : ""),
          isIPV6: true
        };
      }
      function findToken(str, token) {
        let ind = 0;
        for (let i = 0; i < str.length; i++) {
          if (str[i] === token) ind++;
        }
        return ind;
      }
      function removeDotSegments(path) {
        let input = path;
        const output = [];
        let nextSlash = -1;
        let len = 0;
        while (len = input.length) {
          if (len === 1) {
            if (input === ".") {
              break;
            } else if (input === "/") {
              output.push("/");
              break;
            } else {
              output.push(input);
              break;
            }
          } else if (len === 2) {
            if (input[0] === ".") {
              if (input[1] === ".") {
                break;
              } else if (input[1] === "/") {
                input = input.slice(2);
                continue;
              }
            } else if (input[0] === "/") {
              if (input[1] === "." || input[1] === "/") {
                output.push("/");
                break;
              }
            }
          } else if (len === 3) {
            if (input === "/..") {
              if (output.length !== 0) {
                output.pop();
              }
              output.push("/");
              break;
            }
          }
          if (input[0] === ".") {
            if (input[1] === ".") {
              if (input[2] === "/") {
                input = input.slice(3);
                continue;
              }
            } else if (input[1] === "/") {
              input = input.slice(2);
              continue;
            }
          } else if (input[0] === "/") {
            if (input[1] === ".") {
              if (input[2] === "/") {
                input = input.slice(2);
                continue;
              } else if (input[2] === ".") {
                if (input[3] === "/") {
                  input = input.slice(3);
                  if (output.length !== 0) {
                    output.pop();
                  }
                  continue;
                }
              }
            }
          }
          if ((nextSlash = input.indexOf("/", 1)) === -1) {
            output.push(input);
            break;
          } else {
            output.push(input.slice(0, nextSlash));
            input = input.slice(nextSlash);
          }
        }
        return output.join("");
      }
      function removeDotSegmentsRelative(path) {
        if (path === "" || path[0] === "/") {
          return removeDotSegments(path);
        }
        const segments = path.split("/");
        const last = segments.length - 1;
        const output = [];
        let trailingDirectory = false;
        for (let i = 0; i <= last; i++) {
          const segment = segments[i];
          if (segment === "." || segment === "..") {
            if (segment === "..") {
              if (output.length !== 0 && output[output.length - 1] !== "..") {
                output.pop();
              } else {
                output.push("..");
              }
            }
            trailingDirectory = i === last;
          } else {
            output.push(segment);
          }
        }
        if (trailingDirectory && output[output.length - 1] !== "..") {
          output.push("");
        }
        if (output.length === 0 || output[0] === "" || output[0].includes(":")) {
          output.unshift(".");
        }
        return output.join("/");
      }
      var HOST_DELIMS = { "@": "%40", "/": "%2F", "?": "%3F", "#": "%23", ":": "%3A" };
      var HOST_DELIM_RE = /[@/?#:]/g;
      var HOST_DELIM_NO_COLON_RE = /[@/?#]/g;
      function reescapeHostDelimiters(host, isIP) {
        const re = isIP ? HOST_DELIM_NO_COLON_RE : HOST_DELIM_RE;
        re.lastIndex = 0;
        return host.replace(re, (ch) => HOST_DELIMS[ch]);
      }
      function normalizePercentEncoding(input, decodeUnreserved = false) {
        if (input.indexOf("%") === -1) {
          return input;
        }
        let output = "";
        for (let i = 0; i < input.length; i++) {
          if (input[i] === "%" && i + 2 < input.length) {
            const hex = input.slice(i + 1, i + 3);
            if (isHexPair(hex)) {
              const normalizedHex = hex.toUpperCase();
              const decoded = String.fromCharCode(parseInt(normalizedHex, 16));
              if (decodeUnreserved && isUnreserved(decoded)) {
                output += decoded;
              } else {
                output += "%" + normalizedHex;
              }
              i += 2;
              continue;
            }
          }
          output += input[i];
        }
        return output;
      }
      function normalizePathEncoding(input) {
        let output = "";
        for (let i = 0; i < input.length; i++) {
          const ch = input[i];
          if (ch === "%" && i + 2 < input.length) {
            const hex = input.slice(i + 1, i + 3);
            if (isHexPair(hex)) {
              const normalizedHex = hex.toUpperCase();
              const decoded = String.fromCharCode(parseInt(normalizedHex, 16));
              if (decoded !== "." && isUnreserved(decoded)) {
                output += decoded;
              } else {
                output += "%" + normalizedHex;
              }
              i += 2;
              continue;
            }
          }
          if (isPathCharacter(ch)) {
            output += ch;
          } else {
            const code = input.charCodeAt(i);
            if (code < 128) {
              output += isEscapeSafe(code) ? ch : BYTE_HEX[code];
            } else if (code < 55296 || code > 57343) {
              output += percentEncodeNonAscii(code);
            } else if (code <= 56319 && i + 1 < input.length) {
              const low = input.charCodeAt(i + 1);
              if (low >= 56320 && low <= 57343) {
                output += percentEncodeNonAscii(65536 + (code - 55296 << 10) + (low - 56320));
                i++;
              } else {
                output += percentEncodeNonAscii(65533);
              }
            } else {
              output += percentEncodeNonAscii(65533);
            }
          }
        }
        return output;
      }
      function serializePathEncoding(input, pathNoScheme = false) {
        let output = "";
        let firstSegment = pathNoScheme && input[0] !== "/";
        for (let i = 0; i < input.length; i++) {
          const ch = input[i];
          if (ch === "%" && i + 2 < input.length) {
            const hex = input.slice(i + 1, i + 3);
            if (isHexPair(hex)) {
              output += "%" + hex.toUpperCase();
              i += 2;
              continue;
            }
          }
          if (ch === "/") {
            firstSegment = false;
          }
          if (isPathCharacter(ch) && (ch !== ":" || !firstSegment)) {
            output += ch;
          } else {
            const code = input.charCodeAt(i);
            if (code < 128) {
              output += BYTE_HEX[code];
            } else if (code < 55296 || code > 57343) {
              output += percentEncodeNonAscii(code);
            } else if (code <= 56319 && i + 1 < input.length) {
              const low = input.charCodeAt(i + 1);
              if (low >= 56320 && low <= 57343) {
                output += percentEncodeNonAscii(65536 + (code - 55296 << 10) + (low - 56320));
                i++;
              } else {
                output += percentEncodeNonAscii(65533);
              }
            } else {
              output += percentEncodeNonAscii(65533);
            }
          }
        }
        return output;
      }
      function encodeComponent(input, isAllowed) {
        let output = "";
        for (let i = 0; i < input.length; i++) {
          const ch = input[i];
          if (ch === "%" && i + 2 < input.length) {
            const hex = input.slice(i + 1, i + 3);
            if (isHexPair(hex)) {
              output += "%" + hex.toUpperCase();
              i += 2;
              continue;
            }
          }
          if (isAllowed(ch)) {
            output += ch;
          } else {
            const code = input.charCodeAt(i);
            if (code < 128) {
              output += BYTE_HEX[code];
            } else if (code < 55296 || code > 57343) {
              output += percentEncodeNonAscii(code);
            } else if (code <= 56319 && i + 1 < input.length) {
              const low = input.charCodeAt(i + 1);
              if (low >= 56320 && low <= 57343) {
                output += percentEncodeNonAscii(65536 + (code - 55296 << 10) + (low - 56320));
                i++;
              } else {
                output += percentEncodeNonAscii(65533);
              }
            } else {
              output += percentEncodeNonAscii(65533);
            }
          }
        }
        return output;
      }
      function encodeUserinfo(input) {
        return encodeComponent(input, isUserinfoCharacter);
      }
      function encodeQuery(input) {
        return encodeComponent(input, isQueryFragmentCharacter);
      }
      function encodeFragment(input) {
        return encodeComponent(input, isQueryFragmentCharacter);
      }
      function isEscapeSafe(cp) {
        return cp >= 48 && cp <= 57 || cp >= 65 && cp <= 90 || cp >= 97 && cp <= 122 || cp === 42 || cp === 43 || cp === 45 || cp === 46 || cp === 47 || cp === 64 || cp === 95;
      }
      function normalizeQueryFragmentEncoding(input) {
        let output = "";
        for (let i = 0; i < input.length; i++) {
          const ch = input[i];
          if (ch === "%" && i + 2 < input.length) {
            const hex = input.slice(i + 1, i + 3);
            if (isHexPair(hex)) {
              const normalizedHex = hex.toUpperCase();
              const decoded = String.fromCharCode(parseInt(normalizedHex, 16));
              if (isUnreserved(decoded)) {
                output += decoded;
              } else {
                output += "%" + normalizedHex;
              }
              i += 2;
              continue;
            }
          }
          if (isQueryFragmentCharacter(ch)) {
            output += ch;
          } else {
            const code = input.charCodeAt(i);
            if (code < 128) {
              output += isEscapeSafe(code) ? ch : BYTE_HEX[code];
            } else if (code < 55296 || code > 57343) {
              output += percentEncodeNonAscii(code);
            } else if (code <= 56319 && i + 1 < input.length) {
              const low = input.charCodeAt(i + 1);
              if (low >= 56320 && low <= 57343) {
                output += percentEncodeNonAscii(65536 + (code - 55296 << 10) + (low - 56320));
                i++;
              } else {
                output += percentEncodeNonAscii(65533);
              }
            } else {
              output += percentEncodeNonAscii(65533);
            }
          }
        }
        return output;
      }
      function escapePreservingEscapes(input) {
        let output = "";
        for (let i = 0; i < input.length; i++) {
          if (input[i] === "%" && i + 2 < input.length) {
            const hex = input.slice(i + 1, i + 3);
            if (isHexPair(hex)) {
              output += "%" + hex.toUpperCase();
              i += 2;
              continue;
            }
          }
          output += escape(input[i]);
        }
        return output;
      }
      function recomposeAuthority(component) {
        const uriTokens = [];
        if (component.userinfo !== void 0) {
          uriTokens.push(encodeUserinfo(component.userinfo));
          uriTokens.push("@");
        }
        if (component.host !== void 0) {
          let host = component.host;
          if (!isIPv4(host)) {
            let ipV6res = normalizeIPv6(host);
            if (ipV6res.isIPV6 !== true && ipV6res.isIPVFuture !== true) {
              host = normalizePercentEncoding(host, true);
              ipV6res = normalizeIPv6(host);
            }
            if (ipV6res.isIPV6 === true || ipV6res.isIPVFuture === true) {
              host = `[${ipV6res.escapedHost}]`;
            } else {
              host = reescapeHostDelimiters(host, false);
            }
          }
          uriTokens.push(host);
        }
        if (typeof component.port === "number" || typeof component.port === "string") {
          const port = String(component.port);
          if (!isPort(port)) {
            throw new TypeError("URI port is malformed.");
          }
          uriTokens.push(":");
          uriTokens.push(port);
        }
        return uriTokens.length ? uriTokens.join("") : void 0;
      }
      module.exports = {
        nonSimpleDomain,
        recomposeAuthority,
        reescapeHostDelimiters,
        normalizePercentEncoding,
        normalizePathEncoding,
        serializePathEncoding,
        normalizeQueryFragmentEncoding,
        encodeUserinfo,
        encodeQuery,
        encodeFragment,
        escapePreservingEscapes,
        removeDotSegments,
        removeDotSegmentsRelative,
        isIPv4,
        isUUID,
        normalizeIPv6,
        stringArrayToHexStripped
      };
    }
  });

  // redprompt/node_modules/.pnpm/fast-uri@3.1.9/node_modules/fast-uri/lib/schemes.js
  var require_schemes = __commonJS({
    "redprompt/node_modules/.pnpm/fast-uri@3.1.9/node_modules/fast-uri/lib/schemes.js"(exports, module) {
      "use strict";
      var { isUUID } = require_utils();
      var URN_REG = /^([\da-z][\d\-a-z]{0,31}):((?:[\w!$'()*+,\-./:;=@]|%[\da-f]{2})+)$/iu;
      var supportedSchemeNames = (
        /** @type {const} */
        [
          "http",
          "https",
          "ws",
          "wss",
          "urn",
          "urn:uuid"
        ]
      );
      function isValidSchemeName(name) {
        return supportedSchemeNames.indexOf(
          /** @type {*} */
          name
        ) !== -1;
      }
      function wsIsSecure(wsComponent) {
        if (wsComponent.secure === true) {
          return true;
        } else if (wsComponent.secure === false) {
          return false;
        } else if (wsComponent.scheme) {
          return wsComponent.scheme.length === 3 && (wsComponent.scheme[0] === "w" || wsComponent.scheme[0] === "W") && (wsComponent.scheme[1] === "s" || wsComponent.scheme[1] === "S") && (wsComponent.scheme[2] === "s" || wsComponent.scheme[2] === "S");
        } else {
          return false;
        }
      }
      function httpParse(component) {
        if (!component.host) {
          component.error = component.error || "HTTP URIs must have a host.";
        }
        return component;
      }
      function httpSerialize(component) {
        const secure = String(component.scheme).toLowerCase() === "https";
        if (component.port === (secure ? 443 : 80) || component.port === "") {
          component.port = void 0;
        }
        if (!component.path) {
          component.path = "/";
        }
        return component;
      }
      function wsParse(wsComponent) {
        wsComponent.secure = wsIsSecure(wsComponent);
        wsComponent.resourceName = (wsComponent.path || "/") + (wsComponent.query ? "?" + wsComponent.query : "");
        wsComponent.path = void 0;
        wsComponent.query = void 0;
        return wsComponent;
      }
      function wsSerialize(wsComponent) {
        if (wsComponent.port === (wsIsSecure(wsComponent) ? 443 : 80) || wsComponent.port === "") {
          wsComponent.port = void 0;
        }
        if (typeof wsComponent.secure === "boolean") {
          wsComponent.scheme = wsComponent.secure ? "wss" : "ws";
          wsComponent.secure = void 0;
        }
        if (wsComponent.resourceName) {
          const queryIndex = wsComponent.resourceName.indexOf("?");
          const path = queryIndex === -1 ? wsComponent.resourceName : wsComponent.resourceName.slice(0, queryIndex);
          wsComponent.path = path && path !== "/" ? path : void 0;
          wsComponent.query = queryIndex === -1 ? void 0 : wsComponent.resourceName.slice(queryIndex + 1);
          wsComponent.resourceName = void 0;
        }
        wsComponent.fragment = void 0;
        return wsComponent;
      }
      function urnParse(urnComponent, options) {
        if (!urnComponent.path) {
          urnComponent.error = "URN can not be parsed";
          return urnComponent;
        }
        const matches = urnComponent.path.match(URN_REG);
        if (matches && matches[0] === urnComponent.path) {
          const scheme = options.scheme || urnComponent.scheme || "urn";
          urnComponent.nid = matches[1].toLowerCase();
          urnComponent.nss = matches[2];
          const urnScheme = `${scheme}:${options.nid || urnComponent.nid}`;
          const schemeHandler = getSchemeHandler(urnScheme);
          urnComponent.path = void 0;
          if (schemeHandler) {
            urnComponent = schemeHandler.parse(urnComponent, options);
          }
        } else {
          urnComponent.error = urnComponent.error || "URN can not be parsed.";
        }
        return urnComponent;
      }
      function urnSerialize(urnComponent, options) {
        if (urnComponent.nid === void 0) {
          throw new Error("URN without nid cannot be serialized");
        }
        const scheme = options.scheme || urnComponent.scheme || "urn";
        const nid = urnComponent.nid.toLowerCase();
        const urnScheme = `${scheme}:${options.nid || nid}`;
        const schemeHandler = getSchemeHandler(urnScheme);
        if (schemeHandler) {
          urnComponent = schemeHandler.serialize(urnComponent, options);
        }
        const uriComponent = urnComponent;
        const nss = urnComponent.nss;
        uriComponent.path = `${nid || options.nid}:${nss}`;
        options.skipEscape = true;
        return uriComponent;
      }
      function urnuuidParse(urnComponent, options) {
        const uuidComponent = urnComponent;
        uuidComponent.uuid = uuidComponent.nss;
        uuidComponent.nss = void 0;
        if (!options.tolerant && (!uuidComponent.uuid || !isUUID(uuidComponent.uuid))) {
          uuidComponent.error = uuidComponent.error || "UUID is not valid.";
        }
        return uuidComponent;
      }
      function urnuuidSerialize(uuidComponent) {
        const urnComponent = uuidComponent;
        urnComponent.nss = (uuidComponent.uuid || "").toLowerCase();
        return urnComponent;
      }
      var http = (
        /** @type {SchemeHandler} */
        {
          scheme: "http",
          domainHost: true,
          parse: httpParse,
          serialize: httpSerialize
        }
      );
      var https = (
        /** @type {SchemeHandler} */
        {
          scheme: "https",
          domainHost: http.domainHost,
          parse: httpParse,
          serialize: httpSerialize
        }
      );
      var ws = (
        /** @type {SchemeHandler} */
        {
          scheme: "ws",
          domainHost: true,
          parse: wsParse,
          serialize: wsSerialize
        }
      );
      var wss = (
        /** @type {SchemeHandler} */
        {
          scheme: "wss",
          domainHost: ws.domainHost,
          parse: ws.parse,
          serialize: ws.serialize
        }
      );
      var urn = (
        /** @type {SchemeHandler} */
        {
          scheme: "urn",
          parse: urnParse,
          serialize: urnSerialize,
          skipNormalize: true
        }
      );
      var urnuuid = (
        /** @type {SchemeHandler} */
        {
          scheme: "urn:uuid",
          parse: urnuuidParse,
          serialize: urnuuidSerialize,
          skipNormalize: true
        }
      );
      var SCHEMES = (
        /** @type {Record<SchemeName, SchemeHandler>} */
        {
          http,
          https,
          ws,
          wss,
          urn,
          "urn:uuid": urnuuid
        }
      );
      Object.setPrototypeOf(SCHEMES, null);
      function getSchemeHandler(scheme) {
        return scheme && (SCHEMES[
          /** @type {SchemeName} */
          scheme
        ] || SCHEMES[
          /** @type {SchemeName} */
          scheme.toLowerCase()
        ]) || void 0;
      }
      module.exports = {
        wsIsSecure,
        SCHEMES,
        isValidSchemeName,
        getSchemeHandler
      };
    }
  });

  // redprompt/node_modules/.pnpm/fast-uri@3.1.9/node_modules/fast-uri/index.js
  var require_fast_uri = __commonJS({
    "redprompt/node_modules/.pnpm/fast-uri@3.1.9/node_modules/fast-uri/index.js"(exports, module) {
      "use strict";
      var { normalizeIPv6, removeDotSegments, removeDotSegmentsRelative, recomposeAuthority, normalizePercentEncoding, normalizePathEncoding, serializePathEncoding, normalizeQueryFragmentEncoding, encodeQuery, encodeFragment, reescapeHostDelimiters, isIPv4, nonSimpleDomain } = require_utils();
      var { SCHEMES, getSchemeHandler } = require_schemes();
      var VALID_SCHEME = /^[A-Za-z][A-Za-z0-9+.-]*$/u;
      var MALFORMED_SCHEME_ERROR = "URI scheme is malformed.";
      var MALFORMED_HOST_ERROR = "URI host is malformed.";
      var FORBIDDEN_DOMAIN_HOST_CHARACTER = /[\0-\x20"#/:<>?@[\\\]^`{|}\x7F]/u;
      function validateScheme(scheme) {
        const stringScheme = String(scheme);
        if (!VALID_SCHEME.test(stringScheme)) {
          throw new TypeError(MALFORMED_SCHEME_ERROR);
        }
        return stringScheme;
      }
      function normalize(uri, options) {
        if (typeof uri === "string") {
          uri = /** @type {T} */
          normalizeString(uri, options);
        } else if (typeof uri === "object") {
          uri = /** @type {T} */
          parse2(serialize(uri, options), options);
        }
        return uri;
      }
      function resolve2(baseURI, relativeURI, options) {
        const schemelessOptions = options ? Object.assign({ scheme: "null" }, options) : { scheme: "null" };
        const {
          parsed: baseParsed,
          malformedAuthorityOrPort: baseMalformed,
          malformedPercentEncoding: baseMalformedPercentEncoding,
          malformedSchemeSpecific: baseMalformedSchemeSpecific,
          malformedHost: baseMalformedHost,
          malformedScheme: baseMalformedScheme
        } = parseWithStatus(baseURI, schemelessOptions);
        const {
          parsed: relativeParsed,
          malformedAuthorityOrPort: relativeMalformed,
          malformedPercentEncoding: relativeMalformedPercentEncoding,
          malformedSchemeSpecific: relativeMalformedSchemeSpecific,
          malformedHost: relativeMalformedHost,
          malformedScheme: relativeMalformedScheme
        } = parseWithStatus(relativeURI, schemelessOptions);
        if (baseMalformed || relativeMalformed || baseMalformedPercentEncoding || relativeMalformedPercentEncoding || baseMalformedSchemeSpecific || relativeMalformedSchemeSpecific || baseMalformedHost || relativeMalformedHost || baseMalformedScheme || relativeMalformedScheme) {
          throw new Error(baseParsed.error || relativeParsed.error || "URI is malformed.");
        }
        const resolved = resolveComponent(baseParsed, relativeParsed, schemelessOptions, true);
        const resolvedSchemeHandler = getSchemeHandler(options && options.scheme || resolved.scheme);
        const resolvedHost = resolved.host;
        const resolvedHostIsIP = resolvedHost !== void 0 && resolvedHost !== "" && (isIPv4(resolvedHost) || normalizeIPv6(resolvedHost).isIPV6);
        if (hasForbiddenDomainHost(resolved, options || {}, resolvedSchemeHandler, resolvedHostIsIP)) {
          throw new Error(MALFORMED_HOST_ERROR);
        }
        canonicalizeHost(resolved, options || {}, resolvedSchemeHandler, resolvedHostIsIP);
        const encodedASCIIHost = resolvedHost && resolvedHost.indexOf("%") !== -1 && !/\P{ASCII}/u.test(resolvedHost);
        if (resolved.error && !encodedASCIIHost) {
          throw new Error(resolved.error);
        }
        schemelessOptions.skipEscape = true;
        return serialize(resolved, schemelessOptions);
      }
      function resolveComponent(base, relative, options, skipNormalization) {
        const target = {};
        if (!skipNormalization) {
          base = parse2(serialize(base, options), options);
          relative = parse2(serialize(relative, options), options);
        }
        options = options || {};
        if (!options.tolerant && relative.scheme) {
          target.scheme = relative.scheme;
          target.userinfo = relative.userinfo;
          target.host = relative.host;
          target.port = relative.port;
          target.path = removeDotSegments(relative.path || "");
          target.query = relative.query;
        } else {
          if (relative.userinfo !== void 0 || relative.host !== void 0 || relative.port !== void 0) {
            target.userinfo = relative.userinfo;
            target.host = relative.host;
            target.port = relative.port;
            target.path = removeDotSegments(relative.path || "");
            target.query = relative.query;
          } else {
            if (!relative.path) {
              target.path = base.path;
              if (relative.query !== void 0) {
                target.query = relative.query;
              } else {
                target.query = base.query;
              }
            } else {
              if (relative.path[0] === "/") {
                target.path = removeDotSegments(relative.path);
              } else {
                const baseHasAuthority = base.userinfo !== void 0 || base.host !== void 0 || base.port !== void 0;
                if (baseHasAuthority && !base.path) {
                  target.path = "/" + relative.path;
                } else if (!base.path) {
                  target.path = relative.path;
                } else {
                  target.path = base.path.slice(0, base.path.lastIndexOf("/") + 1) + relative.path;
                }
                target.path = base.scheme === void 0 && !baseHasAuthority && target.path[0] !== "/" ? removeDotSegmentsRelative(target.path) : removeDotSegments(target.path);
              }
              target.query = relative.query;
            }
            target.userinfo = base.userinfo;
            target.host = base.host;
            target.port = base.port;
          }
          target.scheme = base.scheme;
        }
        target.fragment = relative.fragment;
        return target;
      }
      function equal(uriA, uriB, options) {
        const normalizedA = normalizeComparableURI(uriA, options);
        const normalizedB = normalizeComparableURI(uriB, options);
        return normalizedA !== void 0 && normalizedB !== void 0 && normalizedA === normalizedB;
      }
      function serialize(cmpts, opts) {
        const component = {
          host: cmpts.host,
          scheme: cmpts.scheme,
          userinfo: cmpts.userinfo,
          port: cmpts.port,
          path: cmpts.path,
          query: cmpts.query,
          nid: cmpts.nid,
          nss: cmpts.nss,
          uuid: cmpts.uuid,
          fragment: cmpts.fragment,
          reference: cmpts.reference,
          resourceName: cmpts.resourceName,
          secure: cmpts.secure,
          error: ""
        };
        const options = Object.assign({}, opts);
        const uriTokens = [];
        if (component.scheme) {
          component.scheme = validateScheme(component.scheme);
        }
        const schemeHandler = getSchemeHandler(options.scheme || component.scheme);
        if (schemeHandler && schemeHandler.serialize) schemeHandler.serialize(component, options);
        const hasAuthority = component.userinfo !== void 0 || component.host !== void 0 || component.port !== void 0;
        const schemelessReference = (component.scheme === void 0 || options.reference === "suffix") && !hasAuthority;
        const pathNoScheme = !options.skipEscape && schemelessReference;
        if (component.path !== void 0) {
          if (!options.skipEscape) {
            component.path = serializePathEncoding(component.path, pathNoScheme);
          } else {
            component.path = normalizePercentEncoding(component.path);
          }
        }
        if (options.reference !== "suffix" && component.scheme) {
          component.scheme = validateScheme(component.scheme);
          uriTokens.push(component.scheme, ":");
        }
        const authority = recomposeAuthority(component);
        if (authority !== void 0) {
          if (options.reference !== "suffix") {
            uriTokens.push("//");
          }
          uriTokens.push(authority);
          if (component.path && component.path[0] !== "/") {
            uriTokens.push("/");
          }
        }
        if (component.path !== void 0) {
          let s = component.path;
          if (!options.absolutePath && (!schemeHandler || !schemeHandler.absolutePath)) {
            s = schemelessReference && s[0] !== "/" ? removeDotSegmentsRelative(s) : removeDotSegments(s);
          }
          if (schemelessReference) {
            s = serializePathEncoding(s, true);
          }
          if (authority === void 0 && s[0] === "/" && s[1] === "/") {
            s = "/%2F" + s.slice(2);
          }
          uriTokens.push(s);
        }
        if (component.query !== void 0) {
          uriTokens.push("?", encodeQuery(component.query));
        }
        if (component.fragment !== void 0) {
          uriTokens.push("#", encodeFragment(component.fragment));
        }
        return uriTokens.join("");
      }
      var URI_PARSE = /^(?:([^#/:?]+):)?(?:\/\/((?:([^#/?@]*)@)?(\[[^#/?\]]+\]|[^#/:?]*)(?::(\d*))?))?([^#?]*)(?:\?([^#]*))?(?:#((?:.|[\n\r])*))?/u;
      var AUTHORITY_PREFIX = /^(?:[^#/:?]+:)?\/\/([^/?#]*)/;
      var AUTHORITY_INTRODUCER_REGION = /^(?:[^#/:?]+:)?([/\\\t\n\r]*)/;
      function getParseError(parsed, matches) {
        if (matches[2] !== void 0 && parsed.path && parsed.path[0] !== "/") {
          return 'URI path must start with "/" when authority is present.';
        }
        if (typeof parsed.port === "number" && (parsed.port < 0 || parsed.port > 65535)) {
          return "URI port is malformed.";
        }
        return void 0;
      }
      function hasMalformedPercentEncoding(component) {
        if (component === void 0) return false;
        let percent = component.indexOf("%");
        while (percent !== -1) {
          if (percent + 2 >= component.length || !/^[\da-f]{2}$/iu.test(component.slice(percent + 1, percent + 3))) {
            return true;
          }
          percent = component.indexOf("%", percent + 3);
        }
        return false;
      }
      function isIPLiteral(host) {
        return host[0] === "[" && host[host.length - 1] === "]";
      }
      function hasMalformedComponentPercentEncoding(matches) {
        const host = matches[4];
        return hasMalformedPercentEncoding(matches[3]) || host !== void 0 && !isIPLiteral(host) && hasMalformedPercentEncoding(host) || hasMalformedPercentEncoding(matches[6]) || hasMalformedPercentEncoding(matches[7]) || hasMalformedPercentEncoding(matches[8]);
      }
      function canonicalizeHost(parsed, options, schemeHandler, isIP) {
        if (hasForbiddenDomainHost(parsed, options, schemeHandler, isIP)) {
          parsed.error = parsed.error || MALFORMED_HOST_ERROR;
          return true;
        }
        if (!options.unicodeSupport && (!schemeHandler || !schemeHandler.unicodeSupport) && parsed.host && !isIPLiteral(parsed.host) && (options.domainHost || schemeHandler && schemeHandler.domainHost) && isIP === false && nonSimpleDomain(parsed.host)) {
          let url;
          try {
            url = new URL("http://" + parsed.host);
          } catch (e) {
            parsed.error = parsed.error || "Host's domain name can not be converted to ASCII: " + e;
            return true;
          }
          if (!isHostOnlyURL(url)) {
            parsed.error = parsed.error || MALFORMED_HOST_ERROR;
            return true;
          }
          parsed.host = url.hostname;
        }
        return false;
      }
      function hasForbiddenDomainHost(parsed, options, schemeHandler, isIP) {
        return Boolean(
          parsed.host && isIP === false && !isIPLiteral(parsed.host) && (options.domainHost || schemeHandler && schemeHandler.domainHost) && FORBIDDEN_DOMAIN_HOST_CHARACTER.test(parsed.host)
        );
      }
      function isHostOnlyURL(url) {
        return url.username === "" && url.password === "" && url.port === "" && url.pathname === "/" && url.search === "" && url.hash === "" && url.hostname !== "";
      }
      function parseWithStatus(uri, opts) {
        const options = Object.assign({}, opts);
        const parsed = {
          scheme: void 0,
          userinfo: void 0,
          host: "",
          port: void 0,
          path: "",
          query: void 0,
          fragment: void 0
        };
        let malformedAuthorityOrPort = false;
        let malformedPercentEncoding = false;
        let malformedSchemeSpecific = false;
        let malformedHost = false;
        let malformedIPLiteral = false;
        let malformedScheme = false;
        let isIP = false;
        if (options.reference === "suffix") {
          if (options.scheme) {
            uri = options.scheme + ":" + uri;
          } else {
            uri = "//" + uri;
          }
        }
        const authorityMatch = uri.match(AUTHORITY_PREFIX);
        if (authorityMatch !== null && authorityMatch[1].indexOf("\\") !== -1) {
          parsed.error = "URI authority must not contain a literal backslash.";
          malformedAuthorityOrPort = true;
        }
        const introducerMatch = uri.match(AUTHORITY_INTRODUCER_REGION);
        if (introducerMatch !== null) {
          const region = introducerMatch[1];
          const normalizedRegion = region.replace(/[\t\n\r]/g, "");
          if (normalizedRegion.length >= 2) {
            if (normalizedRegion.slice(0, 2) !== "//") {
              parsed.error = parsed.error || "URI authority must not contain a literal backslash.";
              malformedAuthorityOrPort = true;
            } else if (region.length !== normalizedRegion.length) {
              parsed.error = parsed.error || "URI authority introducer must not contain whitespace.";
              malformedAuthorityOrPort = true;
            }
          }
        }
        const matches = uri.match(URI_PARSE);
        if (matches) {
          parsed.scheme = matches[1];
          parsed.userinfo = matches[3];
          parsed.host = matches[4];
          parsed.port = parseInt(matches[5], 10);
          parsed.path = matches[6] || "";
          parsed.query = matches[7];
          parsed.fragment = matches[8];
          if (parsed.scheme !== void 0) {
            if (VALID_SCHEME.test(parsed.scheme)) {
              parsed.scheme = parsed.scheme.toLowerCase();
            } else {
              parsed.error = parsed.error || MALFORMED_SCHEME_ERROR;
              malformedScheme = true;
            }
          }
          malformedPercentEncoding = hasMalformedComponentPercentEncoding(matches);
          if (malformedPercentEncoding) {
            parsed.error = parsed.error || "URI contains malformed percent-encoding.";
          }
          if (isNaN(parsed.port)) {
            parsed.port = matches[5];
          }
          const parseError = getParseError(parsed, matches);
          if (parseError !== void 0) {
            parsed.error = parsed.error || parseError;
            malformedAuthorityOrPort = true;
          }
          if (parsed.host) {
            const ipv4result = isIPv4(parsed.host);
            if (ipv4result === false) {
              const bracketedIPLiteral = isIPLiteral(parsed.host);
              const hasIPLiteralBracket = parsed.host.indexOf("[") !== -1 || parsed.host.indexOf("]") !== -1;
              const ipv6result = normalizeIPv6(parsed.host);
              isIP = ipv6result.isIPV6 || ipv6result.isIPVFuture === true;
              malformedIPLiteral = hasIPLiteralBracket && (!bracketedIPLiteral || ipv6result.error === true);
              parsed.host = isIP ? ipv6result.host : ipv6result.host.toLowerCase();
              if (malformedIPLiteral) {
                parsed.error = parsed.error || MALFORMED_HOST_ERROR;
                malformedAuthorityOrPort = true;
              }
            } else {
              isIP = true;
            }
          }
          if (parsed.scheme === void 0 && parsed.userinfo === void 0 && parsed.host === void 0 && parsed.port === void 0 && parsed.query === void 0 && !parsed.path) {
            parsed.reference = "same-document";
          } else if (parsed.scheme === void 0) {
            parsed.reference = "relative";
          } else if (parsed.fragment === void 0) {
            parsed.reference = "absolute";
          } else {
            parsed.reference = "uri";
          }
          if (options.reference && options.reference !== "suffix" && options.reference !== parsed.reference) {
            parsed.error = parsed.error || "URI is not a " + options.reference + " reference.";
          }
          const schemeHandler = getSchemeHandler(options.scheme || parsed.scheme);
          if (!malformedIPLiteral) {
            malformedHost = canonicalizeHost(parsed, options, schemeHandler, isIP);
          }
          if (uri.indexOf("%") !== -1 && parsed.host !== void 0 && !malformedIPLiteral) {
            let host = isIP ? parsed.host : normalizePercentEncoding(parsed.host, true);
            if (!isIP) {
              host = normalizePercentEncoding(host.toLowerCase());
            }
            parsed.host = isIP || options.scheme !== "null" ? reescapeHostDelimiters(host, isIP) : host;
          }
          if (!schemeHandler || schemeHandler && !schemeHandler.skipNormalize) {
            if (parsed.path) {
              parsed.path = normalizePathEncoding(parsed.path);
            }
            if (parsed.query) {
              parsed.query = normalizeQueryFragmentEncoding(parsed.query);
            }
            if (parsed.fragment) {
              parsed.fragment = normalizeQueryFragmentEncoding(parsed.fragment);
            }
          }
          if (schemeHandler && schemeHandler.parse) {
            schemeHandler.parse(parsed, options);
            if (schemeHandler === SCHEMES.urn && parsed.nid === void 0) {
              malformedSchemeSpecific = true;
            }
          }
        } else {
          parsed.error = parsed.error || "URI can not be parsed.";
        }
        return { parsed, malformedAuthorityOrPort, malformedPercentEncoding, malformedSchemeSpecific, malformedHost, malformedScheme };
      }
      function parse2(uri, opts) {
        return parseWithStatus(uri, opts).parsed;
      }
      function normalizeString(uri, opts) {
        return normalizeStringWithStatus(uri, opts).normalized;
      }
      function normalizeStringWithStatus(uri, opts) {
        const { parsed, malformedAuthorityOrPort, malformedPercentEncoding, malformedSchemeSpecific, malformedHost, malformedScheme } = parseWithStatus(uri, opts);
        return {
          normalized: malformedAuthorityOrPort || malformedPercentEncoding || malformedSchemeSpecific || malformedHost || malformedScheme ? uri : serialize(parsed, opts),
          malformedAuthorityOrPort,
          malformedPercentEncoding,
          malformedSchemeSpecific,
          malformedHost,
          malformedScheme
        };
      }
      function normalizeComparableURI(uri, opts) {
        if (typeof uri !== "string" && typeof uri !== "object") {
          return void 0;
        }
        let value;
        try {
          value = typeof uri === "string" ? uri : serialize(uri, opts);
        } catch {
          return void 0;
        }
        const { normalized, malformedAuthorityOrPort, malformedPercentEncoding, malformedSchemeSpecific, malformedHost, malformedScheme } = normalizeStringWithStatus(value, opts);
        return malformedAuthorityOrPort || malformedPercentEncoding || malformedSchemeSpecific || malformedHost || malformedScheme ? void 0 : normalized;
      }
      var fastUri = {
        SCHEMES,
        normalize,
        resolve: resolve2,
        resolveComponent,
        equal,
        serialize,
        parse: parse2
      };
      module.exports = fastUri;
      module.exports.default = fastUri;
      module.exports.fastUri = fastUri;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/runtime/uri.js
  var require_uri = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/runtime/uri.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var uri = require_fast_uri();
      uri.code = 'require("ajv/dist/runtime/uri").default';
      exports.default = uri;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/core.js
  var require_core = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/core.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.CodeGen = exports.Name = exports.nil = exports.stringify = exports.str = exports._ = exports.KeywordCxt = void 0;
      var validate_1 = require_validate();
      Object.defineProperty(exports, "KeywordCxt", { enumerable: true, get: function() {
        return validate_1.KeywordCxt;
      } });
      var codegen_1 = require_codegen();
      Object.defineProperty(exports, "_", { enumerable: true, get: function() {
        return codegen_1._;
      } });
      Object.defineProperty(exports, "str", { enumerable: true, get: function() {
        return codegen_1.str;
      } });
      Object.defineProperty(exports, "stringify", { enumerable: true, get: function() {
        return codegen_1.stringify;
      } });
      Object.defineProperty(exports, "nil", { enumerable: true, get: function() {
        return codegen_1.nil;
      } });
      Object.defineProperty(exports, "Name", { enumerable: true, get: function() {
        return codegen_1.Name;
      } });
      Object.defineProperty(exports, "CodeGen", { enumerable: true, get: function() {
        return codegen_1.CodeGen;
      } });
      var validation_error_1 = require_validation_error();
      var ref_error_1 = require_ref_error();
      var rules_1 = require_rules();
      var compile_1 = require_compile();
      var codegen_2 = require_codegen();
      var resolve_1 = require_resolve();
      var dataType_1 = require_dataType();
      var util_1 = require_util();
      var $dataRefSchema = require_data();
      var uri_1 = require_uri();
      var defaultRegExp = (str, flags) => new RegExp(str, flags);
      defaultRegExp.code = "new RegExp";
      var META_IGNORE_OPTIONS = ["removeAdditional", "useDefaults", "coerceTypes"];
      var EXT_SCOPE_NAMES = /* @__PURE__ */ new Set([
        "validate",
        "serialize",
        "parse",
        "wrapper",
        "root",
        "schema",
        "keyword",
        "pattern",
        "formats",
        "validate$data",
        "func",
        "obj",
        "Error"
      ]);
      var removedOptions = {
        errorDataPath: "",
        format: "`validateFormats: false` can be used instead.",
        nullable: '"nullable" keyword is supported by default.',
        jsonPointers: "Deprecated jsPropertySyntax can be used instead.",
        extendRefs: "Deprecated ignoreKeywordsWithRef can be used instead.",
        missingRefs: "Pass empty schema with $id that should be ignored to ajv.addSchema.",
        processCode: "Use option `code: {process: (code, schemaEnv: object) => string}`",
        sourceCode: "Use option `code: {source: true}`",
        strictDefaults: "It is default now, see option `strict`.",
        strictKeywords: "It is default now, see option `strict`.",
        uniqueItems: '"uniqueItems" keyword is always validated.',
        unknownFormats: "Disable strict mode or pass `true` to `ajv.addFormat` (or `formats` option).",
        cache: "Map is used as cache, schema object as key.",
        serialize: "Map is used as cache, schema object as key.",
        ajvErrors: "It is default now."
      };
      var deprecatedOptions = {
        ignoreKeywordsWithRef: "",
        jsPropertySyntax: "",
        unicode: '"minLength"/"maxLength" account for unicode characters by default.'
      };
      var MAX_EXPRESSION = 200;
      function requiredOptions(o) {
        var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q, _r, _s, _t, _u, _v, _w, _x, _y, _z, _0;
        const s = o.strict;
        const _optz = (_a = o.code) === null || _a === void 0 ? void 0 : _a.optimize;
        const optimize = _optz === true || _optz === void 0 ? 1 : _optz || 0;
        const regExp = (_c = (_b = o.code) === null || _b === void 0 ? void 0 : _b.regExp) !== null && _c !== void 0 ? _c : defaultRegExp;
        const uriResolver = (_d = o.uriResolver) !== null && _d !== void 0 ? _d : uri_1.default;
        return {
          strictSchema: (_f = (_e = o.strictSchema) !== null && _e !== void 0 ? _e : s) !== null && _f !== void 0 ? _f : true,
          strictNumbers: (_h = (_g = o.strictNumbers) !== null && _g !== void 0 ? _g : s) !== null && _h !== void 0 ? _h : true,
          strictTypes: (_k = (_j = o.strictTypes) !== null && _j !== void 0 ? _j : s) !== null && _k !== void 0 ? _k : "log",
          strictTuples: (_m = (_l = o.strictTuples) !== null && _l !== void 0 ? _l : s) !== null && _m !== void 0 ? _m : "log",
          strictRequired: (_p = (_o = o.strictRequired) !== null && _o !== void 0 ? _o : s) !== null && _p !== void 0 ? _p : false,
          code: o.code ? { ...o.code, optimize, regExp } : { optimize, regExp },
          loopRequired: (_q = o.loopRequired) !== null && _q !== void 0 ? _q : MAX_EXPRESSION,
          loopEnum: (_r = o.loopEnum) !== null && _r !== void 0 ? _r : MAX_EXPRESSION,
          meta: (_s = o.meta) !== null && _s !== void 0 ? _s : true,
          messages: (_t = o.messages) !== null && _t !== void 0 ? _t : true,
          inlineRefs: (_u = o.inlineRefs) !== null && _u !== void 0 ? _u : true,
          schemaId: (_v = o.schemaId) !== null && _v !== void 0 ? _v : "$id",
          addUsedSchema: (_w = o.addUsedSchema) !== null && _w !== void 0 ? _w : true,
          validateSchema: (_x = o.validateSchema) !== null && _x !== void 0 ? _x : true,
          validateFormats: (_y = o.validateFormats) !== null && _y !== void 0 ? _y : true,
          unicodeRegExp: (_z = o.unicodeRegExp) !== null && _z !== void 0 ? _z : true,
          int32range: (_0 = o.int32range) !== null && _0 !== void 0 ? _0 : true,
          uriResolver
        };
      }
      var Ajv2 = class {
        constructor(opts = {}) {
          this.schemas = {};
          this.refs = {};
          this.formats = /* @__PURE__ */ Object.create(null);
          this._compilations = /* @__PURE__ */ new Set();
          this._loading = {};
          this._cache = /* @__PURE__ */ new Map();
          opts = this.opts = { ...opts, ...requiredOptions(opts) };
          const { es5, lines } = this.opts.code;
          this.scope = new codegen_2.ValueScope({ scope: {}, prefixes: EXT_SCOPE_NAMES, es5, lines });
          this.logger = getLogger(opts.logger);
          const formatOpt = opts.validateFormats;
          opts.validateFormats = false;
          this.RULES = (0, rules_1.getRules)();
          checkOptions.call(this, removedOptions, opts, "NOT SUPPORTED");
          checkOptions.call(this, deprecatedOptions, opts, "DEPRECATED", "warn");
          this._metaOpts = getMetaSchemaOptions.call(this);
          if (opts.formats)
            addInitialFormats.call(this);
          this._addVocabularies();
          this._addDefaultMetaSchema();
          if (opts.keywords)
            addInitialKeywords.call(this, opts.keywords);
          if (typeof opts.meta == "object")
            this.addMetaSchema(opts.meta);
          addInitialSchemas.call(this);
          opts.validateFormats = formatOpt;
        }
        _addVocabularies() {
          this.addKeyword("$async");
        }
        _addDefaultMetaSchema() {
          const { $data, meta, schemaId } = this.opts;
          let _dataRefSchema = $dataRefSchema;
          if (schemaId === "id") {
            _dataRefSchema = { ...$dataRefSchema };
            _dataRefSchema.id = _dataRefSchema.$id;
            delete _dataRefSchema.$id;
          }
          if (meta && $data)
            this.addMetaSchema(_dataRefSchema, _dataRefSchema[schemaId], false);
        }
        defaultMeta() {
          const { meta, schemaId } = this.opts;
          return this.opts.defaultMeta = typeof meta == "object" ? meta[schemaId] || meta : void 0;
        }
        validate(schemaKeyRef, data) {
          let v;
          if (typeof schemaKeyRef == "string") {
            v = this.getSchema(schemaKeyRef);
            if (!v)
              throw new Error(`no schema with key or ref "${schemaKeyRef}"`);
          } else {
            v = this.compile(schemaKeyRef);
          }
          const valid = v(data);
          if (!("$async" in v))
            this.errors = v.errors;
          return valid;
        }
        compile(schema4, _meta) {
          const sch = this._addSchema(schema4, _meta);
          return sch.validate || this._compileSchemaEnv(sch);
        }
        compileAsync(schema4, meta) {
          if (typeof this.opts.loadSchema != "function") {
            throw new Error("options.loadSchema should be a function");
          }
          const { loadSchema } = this.opts;
          return runCompileAsync.call(this, schema4, meta);
          async function runCompileAsync(_schema, _meta) {
            await loadMetaSchema.call(this, _schema.$schema);
            const sch = this._addSchema(_schema, _meta);
            return sch.validate || _compileAsync.call(this, sch);
          }
          async function loadMetaSchema($ref) {
            if ($ref && !this.getSchema($ref)) {
              await runCompileAsync.call(this, { $ref }, true);
            }
          }
          async function _compileAsync(sch) {
            try {
              return this._compileSchemaEnv(sch);
            } catch (e) {
              if (!(e instanceof ref_error_1.default))
                throw e;
              checkLoaded.call(this, e);
              await loadMissingSchema.call(this, e.missingSchema);
              return _compileAsync.call(this, sch);
            }
          }
          function checkLoaded({ missingSchema: ref, missingRef }) {
            if (this.refs[ref]) {
              throw new Error(`AnySchema ${ref} is loaded but ${missingRef} cannot be resolved`);
            }
          }
          async function loadMissingSchema(ref) {
            const _schema = await _loadSchema.call(this, ref);
            if (!this.refs[ref])
              await loadMetaSchema.call(this, _schema.$schema);
            if (!this.refs[ref])
              this.addSchema(_schema, ref, meta);
          }
          async function _loadSchema(ref) {
            const p = this._loading[ref];
            if (p)
              return p;
            try {
              return await (this._loading[ref] = loadSchema(ref));
            } finally {
              delete this._loading[ref];
            }
          }
        }
        // Adds schema to the instance
        addSchema(schema4, key, _meta, _validateSchema = this.opts.validateSchema) {
          if (Array.isArray(schema4)) {
            for (const sch of schema4)
              this.addSchema(sch, void 0, _meta, _validateSchema);
            return this;
          }
          let id;
          if (typeof schema4 === "object") {
            const { schemaId } = this.opts;
            id = schema4[schemaId];
            if (id !== void 0 && typeof id != "string") {
              throw new Error(`schema ${schemaId} must be string`);
            }
          }
          key = (0, resolve_1.normalizeId)(key || id);
          this._checkUnique(key);
          this.schemas[key] = this._addSchema(schema4, _meta, key, _validateSchema, true);
          return this;
        }
        // Add schema that will be used to validate other schemas
        // options in META_IGNORE_OPTIONS are alway set to false
        addMetaSchema(schema4, key, _validateSchema = this.opts.validateSchema) {
          this.addSchema(schema4, key, true, _validateSchema);
          return this;
        }
        //  Validate schema against its meta-schema
        validateSchema(schema4, throwOrLogError) {
          if (typeof schema4 == "boolean")
            return true;
          let $schema;
          $schema = schema4.$schema;
          if ($schema !== void 0 && typeof $schema != "string") {
            throw new Error("$schema must be a string");
          }
          $schema = $schema || this.opts.defaultMeta || this.defaultMeta();
          if (!$schema) {
            this.logger.warn("meta-schema not available");
            this.errors = null;
            return true;
          }
          const valid = this.validate($schema, schema4);
          if (!valid && throwOrLogError) {
            const message = "schema is invalid: " + this.errorsText();
            if (this.opts.validateSchema === "log")
              this.logger.error(message);
            else
              throw new Error(message);
          }
          return valid;
        }
        // Get compiled schema by `key` or `ref`.
        // (`key` that was passed to `addSchema` or full schema reference - `schema.$id` or resolved id)
        getSchema(keyRef) {
          let sch;
          while (typeof (sch = getSchEnv.call(this, keyRef)) == "string")
            keyRef = sch;
          if (sch === void 0) {
            const { schemaId } = this.opts;
            const root = new compile_1.SchemaEnv({ schema: {}, schemaId });
            sch = compile_1.resolveSchema.call(this, root, keyRef);
            if (!sch)
              return;
            this.refs[keyRef] = sch;
          }
          return sch.validate || this._compileSchemaEnv(sch);
        }
        // Remove cached schema(s).
        // If no parameter is passed all schemas but meta-schemas are removed.
        // If RegExp is passed all schemas with key/id matching pattern but meta-schemas are removed.
        // Even if schema is referenced by other schemas it still can be removed as other schemas have local references.
        removeSchema(schemaKeyRef) {
          if (schemaKeyRef instanceof RegExp) {
            this._removeAllSchemas(this.schemas, schemaKeyRef);
            this._removeAllSchemas(this.refs, schemaKeyRef);
            return this;
          }
          switch (typeof schemaKeyRef) {
            case "undefined":
              this._removeAllSchemas(this.schemas);
              this._removeAllSchemas(this.refs);
              this._cache.clear();
              return this;
            case "string": {
              const sch = getSchEnv.call(this, schemaKeyRef);
              if (typeof sch == "object")
                this._cache.delete(sch.schema);
              delete this.schemas[schemaKeyRef];
              delete this.refs[schemaKeyRef];
              return this;
            }
            case "object": {
              const cacheKey = schemaKeyRef;
              this._cache.delete(cacheKey);
              let id = schemaKeyRef[this.opts.schemaId];
              if (id) {
                id = (0, resolve_1.normalizeId)(id);
                delete this.schemas[id];
                delete this.refs[id];
              }
              return this;
            }
            default:
              throw new Error("ajv.removeSchema: invalid parameter");
          }
        }
        // add "vocabulary" - a collection of keywords
        addVocabulary(definitions) {
          for (const def of definitions)
            this.addKeyword(def);
          return this;
        }
        addKeyword(kwdOrDef, def) {
          let keyword;
          if (typeof kwdOrDef == "string") {
            keyword = kwdOrDef;
            if (typeof def == "object") {
              this.logger.warn("these parameters are deprecated, see docs for addKeyword");
              def.keyword = keyword;
            }
          } else if (typeof kwdOrDef == "object" && def === void 0) {
            def = kwdOrDef;
            keyword = def.keyword;
            if (Array.isArray(keyword) && !keyword.length) {
              throw new Error("addKeywords: keyword must be string or non-empty array");
            }
          } else {
            throw new Error("invalid addKeywords parameters");
          }
          checkKeyword.call(this, keyword, def);
          if (!def) {
            (0, util_1.eachItem)(keyword, (kwd) => addRule.call(this, kwd));
            return this;
          }
          keywordMetaschema.call(this, def);
          const definition = {
            ...def,
            type: (0, dataType_1.getJSONTypes)(def.type),
            schemaType: (0, dataType_1.getJSONTypes)(def.schemaType)
          };
          (0, util_1.eachItem)(keyword, definition.type.length === 0 ? (k) => addRule.call(this, k, definition) : (k) => definition.type.forEach((t) => addRule.call(this, k, definition, t)));
          return this;
        }
        getKeyword(keyword) {
          const rule = this.RULES.all[keyword];
          return typeof rule == "object" ? rule.definition : !!rule;
        }
        // Remove keyword
        removeKeyword(keyword) {
          const { RULES } = this;
          delete RULES.keywords[keyword];
          delete RULES.all[keyword];
          for (const group of RULES.rules) {
            const i = group.rules.findIndex((rule) => rule.keyword === keyword);
            if (i >= 0)
              group.rules.splice(i, 1);
          }
          return this;
        }
        // Add format
        addFormat(name, format) {
          if (typeof format == "string")
            format = new RegExp(format);
          this.formats[name] = format;
          return this;
        }
        errorsText(errors = this.errors, { separator = ", ", dataVar = "data" } = {}) {
          if (!errors || errors.length === 0)
            return "No errors";
          return errors.map((e) => `${dataVar}${e.instancePath} ${e.message}`).reduce((text, msg) => text + separator + msg);
        }
        $dataMetaSchema(metaSchema, keywordsJsonPointers) {
          const rules = this.RULES.all;
          metaSchema = JSON.parse(JSON.stringify(metaSchema));
          for (const jsonPointer of keywordsJsonPointers) {
            const segments = jsonPointer.split("/").slice(1);
            let keywords = metaSchema;
            for (const seg of segments)
              keywords = keywords[seg];
            for (const key in rules) {
              const rule = rules[key];
              if (typeof rule != "object")
                continue;
              const { $data } = rule.definition;
              const schema4 = keywords[key];
              if ($data && schema4)
                keywords[key] = schemaOrData(schema4);
            }
          }
          return metaSchema;
        }
        _removeAllSchemas(schemas, regex) {
          for (const keyRef in schemas) {
            const sch = schemas[keyRef];
            if (!regex || regex.test(keyRef)) {
              if (typeof sch == "string") {
                delete schemas[keyRef];
              } else if (sch && !sch.meta) {
                this._cache.delete(sch.schema);
                delete schemas[keyRef];
              }
            }
          }
        }
        _addSchema(schema4, meta, baseId, validateSchema = this.opts.validateSchema, addSchema = this.opts.addUsedSchema) {
          let id;
          const { schemaId } = this.opts;
          if (typeof schema4 == "object") {
            id = schema4[schemaId];
          } else {
            if (this.opts.jtd)
              throw new Error("schema must be object");
            else if (typeof schema4 != "boolean")
              throw new Error("schema must be object or boolean");
          }
          let sch = this._cache.get(schema4);
          if (sch !== void 0)
            return sch;
          baseId = (0, resolve_1.normalizeId)(id || baseId);
          const localRefs = resolve_1.getSchemaRefs.call(this, schema4, baseId);
          sch = new compile_1.SchemaEnv({ schema: schema4, schemaId, meta, baseId, localRefs });
          this._cache.set(sch.schema, sch);
          if (addSchema && !baseId.startsWith("#")) {
            if (baseId)
              this._checkUnique(baseId);
            this.refs[baseId] = sch;
          }
          if (validateSchema)
            this.validateSchema(schema4, true);
          return sch;
        }
        _checkUnique(id) {
          if (this.schemas[id] || this.refs[id]) {
            throw new Error(`schema with key or id "${id}" already exists`);
          }
        }
        _compileSchemaEnv(sch) {
          if (sch.meta)
            this._compileMetaSchema(sch);
          else
            compile_1.compileSchema.call(this, sch);
          if (!sch.validate)
            throw new Error("ajv implementation error");
          return sch.validate;
        }
        _compileMetaSchema(sch) {
          const currentOpts = this.opts;
          this.opts = this._metaOpts;
          try {
            compile_1.compileSchema.call(this, sch);
          } finally {
            this.opts = currentOpts;
          }
        }
      };
      Ajv2.ValidationError = validation_error_1.default;
      Ajv2.MissingRefError = ref_error_1.default;
      exports.default = Ajv2;
      function checkOptions(checkOpts, options, msg, log = "error") {
        for (const key in checkOpts) {
          const opt = key;
          if (opt in options)
            this.logger[log](`${msg}: option ${key}. ${checkOpts[opt]}`);
        }
      }
      function getSchEnv(keyRef) {
        keyRef = (0, resolve_1.normalizeId)(keyRef);
        return this.schemas[keyRef] || this.refs[keyRef];
      }
      function addInitialSchemas() {
        const optsSchemas = this.opts.schemas;
        if (!optsSchemas)
          return;
        if (Array.isArray(optsSchemas))
          this.addSchema(optsSchemas);
        else
          for (const key in optsSchemas)
            this.addSchema(optsSchemas[key], key);
      }
      function addInitialFormats() {
        for (const name in this.opts.formats) {
          const format = this.opts.formats[name];
          if (format)
            this.addFormat(name, format);
        }
      }
      function addInitialKeywords(defs) {
        if (Array.isArray(defs)) {
          this.addVocabulary(defs);
          return;
        }
        this.logger.warn("keywords option as map is deprecated, pass array");
        for (const keyword in defs) {
          const def = defs[keyword];
          if (!def.keyword)
            def.keyword = keyword;
          this.addKeyword(def);
        }
      }
      function getMetaSchemaOptions() {
        const metaOpts = { ...this.opts };
        for (const opt of META_IGNORE_OPTIONS)
          delete metaOpts[opt];
        return metaOpts;
      }
      var noLogs = { log() {
      }, warn() {
      }, error() {
      } };
      function getLogger(logger) {
        if (logger === false)
          return noLogs;
        if (logger === void 0)
          return console;
        if (logger.log && logger.warn && logger.error)
          return logger;
        throw new Error("logger must implement log, warn and error methods");
      }
      var KEYWORD_NAME = /^[a-z_$][a-z0-9_$:-]*$/i;
      function checkKeyword(keyword, def) {
        const { RULES } = this;
        (0, util_1.eachItem)(keyword, (kwd) => {
          if (RULES.keywords[kwd])
            throw new Error(`Keyword ${kwd} is already defined`);
          if (!KEYWORD_NAME.test(kwd))
            throw new Error(`Keyword ${kwd} has invalid name`);
        });
        if (!def)
          return;
        if (def.$data && !("code" in def || "validate" in def)) {
          throw new Error('$data keyword must have "code" or "validate" function');
        }
      }
      function addRule(keyword, definition, dataType) {
        var _a;
        const post = definition === null || definition === void 0 ? void 0 : definition.post;
        if (dataType && post)
          throw new Error('keyword with "post" flag cannot have "type"');
        const { RULES } = this;
        let ruleGroup = post ? RULES.post : RULES.rules.find(({ type: t }) => t === dataType);
        if (!ruleGroup) {
          ruleGroup = { type: dataType, rules: [] };
          RULES.rules.push(ruleGroup);
        }
        RULES.keywords[keyword] = true;
        if (!definition)
          return;
        const rule = {
          keyword,
          definition: {
            ...definition,
            type: (0, dataType_1.getJSONTypes)(definition.type),
            schemaType: (0, dataType_1.getJSONTypes)(definition.schemaType)
          }
        };
        if (definition.before)
          addBeforeRule.call(this, ruleGroup, rule, definition.before);
        else
          ruleGroup.rules.push(rule);
        RULES.all[keyword] = rule;
        (_a = definition.implements) === null || _a === void 0 ? void 0 : _a.forEach((kwd) => this.addKeyword(kwd));
      }
      function addBeforeRule(ruleGroup, rule, before) {
        const i = ruleGroup.rules.findIndex((_rule) => _rule.keyword === before);
        if (i >= 0) {
          ruleGroup.rules.splice(i, 0, rule);
        } else {
          ruleGroup.rules.push(rule);
          this.logger.warn(`rule ${before} is not defined`);
        }
      }
      function keywordMetaschema(def) {
        let { metaSchema } = def;
        if (metaSchema === void 0)
          return;
        if (def.$data && this.opts.$data)
          metaSchema = schemaOrData(metaSchema);
        def.validateSchema = this.compile(metaSchema, true);
      }
      var $dataRef = {
        $ref: "https://raw.githubusercontent.com/ajv-validator/ajv/master/lib/refs/data.json#"
      };
      function schemaOrData(schema4) {
        return { anyOf: [schema4, $dataRef] };
      }
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/core/id.js
  var require_id = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/core/id.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var def = {
        keyword: "id",
        code() {
          throw new Error('NOT SUPPORTED: keyword "id", use "$id" for schema ID');
        }
      };
      exports.default = def;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/core/ref.js
  var require_ref = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/core/ref.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.callRef = exports.getValidate = void 0;
      var ref_error_1 = require_ref_error();
      var code_1 = require_code2();
      var codegen_1 = require_codegen();
      var names_1 = require_names();
      var compile_1 = require_compile();
      var util_1 = require_util();
      var def = {
        keyword: "$ref",
        schemaType: "string",
        code(cxt) {
          const { gen, schema: $ref, it } = cxt;
          const { baseId, schemaEnv: env, validateName, opts, self } = it;
          const { root } = env;
          if (($ref === "#" || $ref === "#/") && baseId === root.baseId)
            return callRootRef();
          const schOrEnv = compile_1.resolveRef.call(self, root, baseId, $ref);
          if (schOrEnv === void 0)
            throw new ref_error_1.default(it.opts.uriResolver, baseId, $ref);
          if (schOrEnv instanceof compile_1.SchemaEnv)
            return callValidate(schOrEnv);
          return inlineRefSchema(schOrEnv);
          function callRootRef() {
            if (env === root)
              return callRef(cxt, validateName, env, env.$async);
            const rootName = gen.scopeValue("root", { ref: root });
            return callRef(cxt, (0, codegen_1._)`${rootName}.validate`, root, root.$async);
          }
          function callValidate(sch) {
            const v = getValidate(cxt, sch);
            callRef(cxt, v, sch, sch.$async);
          }
          function inlineRefSchema(sch) {
            const schName = gen.scopeValue("schema", opts.code.source === true ? { ref: sch, code: (0, codegen_1.stringify)(sch) } : { ref: sch });
            const valid = gen.name("valid");
            const schCxt = cxt.subschema({
              schema: sch,
              dataTypes: [],
              schemaPath: codegen_1.nil,
              topSchemaRef: schName,
              errSchemaPath: $ref
            }, valid);
            cxt.mergeEvaluated(schCxt);
            cxt.ok(valid);
          }
        }
      };
      function getValidate(cxt, sch) {
        const { gen } = cxt;
        return sch.validate ? gen.scopeValue("validate", { ref: sch.validate }) : (0, codegen_1._)`${gen.scopeValue("wrapper", { ref: sch })}.validate`;
      }
      exports.getValidate = getValidate;
      function callRef(cxt, v, sch, $async) {
        const { gen, it } = cxt;
        const { allErrors, schemaEnv: env, opts } = it;
        const passCxt = opts.passContext ? names_1.default.this : codegen_1.nil;
        if ($async)
          callAsyncRef();
        else
          callSyncRef();
        function callAsyncRef() {
          if (!env.$async)
            throw new Error("async schema referenced by sync schema");
          const valid = gen.let("valid");
          gen.try(() => {
            gen.code((0, codegen_1._)`await ${(0, code_1.callValidateCode)(cxt, v, passCxt)}`);
            addEvaluatedFrom(v);
            if (!allErrors)
              gen.assign(valid, true);
          }, (e) => {
            gen.if((0, codegen_1._)`!(${e} instanceof ${it.ValidationError})`, () => gen.throw(e));
            addErrorsFrom(e);
            if (!allErrors)
              gen.assign(valid, false);
          });
          cxt.ok(valid);
        }
        function callSyncRef() {
          cxt.result((0, code_1.callValidateCode)(cxt, v, passCxt), () => addEvaluatedFrom(v), () => addErrorsFrom(v));
        }
        function addErrorsFrom(source) {
          const errs = (0, codegen_1._)`${source}.errors`;
          gen.assign(names_1.default.vErrors, (0, codegen_1._)`${names_1.default.vErrors} === null ? ${errs} : ${names_1.default.vErrors}.concat(${errs})`);
          gen.assign(names_1.default.errors, (0, codegen_1._)`${names_1.default.vErrors}.length`);
        }
        function addEvaluatedFrom(source) {
          var _a;
          if (!it.opts.unevaluated)
            return;
          const schEvaluated = (_a = sch === null || sch === void 0 ? void 0 : sch.validate) === null || _a === void 0 ? void 0 : _a.evaluated;
          if (it.props !== true) {
            if (schEvaluated && !schEvaluated.dynamicProps) {
              if (schEvaluated.props !== void 0) {
                it.props = util_1.mergeEvaluated.props(gen, schEvaluated.props, it.props);
              }
            } else {
              const props = gen.var("props", (0, codegen_1._)`${source}.evaluated.props`);
              it.props = util_1.mergeEvaluated.props(gen, props, it.props, codegen_1.Name);
            }
          }
          if (it.items !== true) {
            if (schEvaluated && !schEvaluated.dynamicItems) {
              if (schEvaluated.items !== void 0) {
                it.items = util_1.mergeEvaluated.items(gen, schEvaluated.items, it.items);
              }
            } else {
              const items = gen.var("items", (0, codegen_1._)`${source}.evaluated.items`);
              it.items = util_1.mergeEvaluated.items(gen, items, it.items, codegen_1.Name);
            }
          }
        }
      }
      exports.callRef = callRef;
      exports.default = def;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/core/index.js
  var require_core2 = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/core/index.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var id_1 = require_id();
      var ref_1 = require_ref();
      var core = [
        "$schema",
        "$id",
        "$defs",
        "$vocabulary",
        { keyword: "$comment" },
        "definitions",
        id_1.default,
        ref_1.default
      ];
      exports.default = core;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/limitNumber.js
  var require_limitNumber = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/limitNumber.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var codegen_1 = require_codegen();
      var ops = codegen_1.operators;
      var KWDs = {
        maximum: { okStr: "<=", ok: ops.LTE, fail: ops.GT },
        minimum: { okStr: ">=", ok: ops.GTE, fail: ops.LT },
        exclusiveMaximum: { okStr: "<", ok: ops.LT, fail: ops.GTE },
        exclusiveMinimum: { okStr: ">", ok: ops.GT, fail: ops.LTE }
      };
      var error = {
        message: ({ keyword, schemaCode }) => (0, codegen_1.str)`must be ${KWDs[keyword].okStr} ${schemaCode}`,
        params: ({ keyword, schemaCode }) => (0, codegen_1._)`{comparison: ${KWDs[keyword].okStr}, limit: ${schemaCode}}`
      };
      var def = {
        keyword: Object.keys(KWDs),
        type: "number",
        schemaType: "number",
        $data: true,
        error,
        code(cxt) {
          const { keyword, data, schemaCode } = cxt;
          cxt.fail$data((0, codegen_1._)`${data} ${KWDs[keyword].fail} ${schemaCode} || isNaN(${data})`);
        }
      };
      exports.default = def;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/multipleOf.js
  var require_multipleOf = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/multipleOf.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var codegen_1 = require_codegen();
      var error = {
        message: ({ schemaCode }) => (0, codegen_1.str)`must be multiple of ${schemaCode}`,
        params: ({ schemaCode }) => (0, codegen_1._)`{multipleOf: ${schemaCode}}`
      };
      var def = {
        keyword: "multipleOf",
        type: "number",
        schemaType: "number",
        $data: true,
        error,
        code(cxt) {
          const { gen, data, schemaCode, it } = cxt;
          const prec = it.opts.multipleOfPrecision;
          const res = gen.let("res");
          const invalid = prec ? (0, codegen_1._)`Math.abs(Math.round(${res}) - ${res}) > 1e-${prec}` : (0, codegen_1._)`${res} !== parseInt(${res})`;
          cxt.fail$data((0, codegen_1._)`(${schemaCode} === 0 || (${res} = ${data}/${schemaCode}, ${invalid}))`);
        }
      };
      exports.default = def;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/runtime/ucs2length.js
  var require_ucs2length = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/runtime/ucs2length.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      function ucs2length(str) {
        const len = str.length;
        let length = 0;
        let pos = 0;
        let value;
        while (pos < len) {
          length++;
          value = str.charCodeAt(pos++);
          if (value >= 55296 && value <= 56319 && pos < len) {
            value = str.charCodeAt(pos);
            if ((value & 64512) === 56320)
              pos++;
          }
        }
        return length;
      }
      exports.default = ucs2length;
      ucs2length.code = 'require("ajv/dist/runtime/ucs2length").default';
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/limitLength.js
  var require_limitLength = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/limitLength.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var codegen_1 = require_codegen();
      var util_1 = require_util();
      var ucs2length_1 = require_ucs2length();
      var error = {
        message({ keyword, schemaCode }) {
          const comp = keyword === "maxLength" ? "more" : "fewer";
          return (0, codegen_1.str)`must NOT have ${comp} than ${schemaCode} characters`;
        },
        params: ({ schemaCode }) => (0, codegen_1._)`{limit: ${schemaCode}}`
      };
      var def = {
        keyword: ["maxLength", "minLength"],
        type: "string",
        schemaType: "number",
        $data: true,
        error,
        code(cxt) {
          const { keyword, data, schemaCode, it } = cxt;
          const op = keyword === "maxLength" ? codegen_1.operators.GT : codegen_1.operators.LT;
          const len = it.opts.unicode === false ? (0, codegen_1._)`${data}.length` : (0, codegen_1._)`${(0, util_1.useFunc)(cxt.gen, ucs2length_1.default)}(${data})`;
          cxt.fail$data((0, codegen_1._)`${len} ${op} ${schemaCode}`);
        }
      };
      exports.default = def;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/pattern.js
  var require_pattern = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/pattern.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var code_1 = require_code2();
      var util_1 = require_util();
      var codegen_1 = require_codegen();
      var error = {
        message: ({ schemaCode }) => (0, codegen_1.str)`must match pattern "${schemaCode}"`,
        params: ({ schemaCode }) => (0, codegen_1._)`{pattern: ${schemaCode}}`
      };
      var def = {
        keyword: "pattern",
        type: "string",
        schemaType: "string",
        $data: true,
        error,
        code(cxt) {
          const { gen, data, $data, schema: schema4, schemaCode, it } = cxt;
          const u = it.opts.unicodeRegExp ? "u" : "";
          if ($data) {
            const { regExp } = it.opts.code;
            const regExpCode = regExp.code === "new RegExp" ? (0, codegen_1._)`new RegExp` : (0, util_1.useFunc)(gen, regExp);
            const valid = gen.let("valid");
            gen.try(() => gen.assign(valid, (0, codegen_1._)`${regExpCode}(${schemaCode}, ${u}).test(${data})`), () => gen.assign(valid, false));
            cxt.fail$data((0, codegen_1._)`!${valid}`);
          } else {
            const regExp = (0, code_1.usePattern)(cxt, schema4);
            cxt.fail$data((0, codegen_1._)`!${regExp}.test(${data})`);
          }
        }
      };
      exports.default = def;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/limitProperties.js
  var require_limitProperties = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/limitProperties.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var codegen_1 = require_codegen();
      var error = {
        message({ keyword, schemaCode }) {
          const comp = keyword === "maxProperties" ? "more" : "fewer";
          return (0, codegen_1.str)`must NOT have ${comp} than ${schemaCode} properties`;
        },
        params: ({ schemaCode }) => (0, codegen_1._)`{limit: ${schemaCode}}`
      };
      var def = {
        keyword: ["maxProperties", "minProperties"],
        type: "object",
        schemaType: "number",
        $data: true,
        error,
        code(cxt) {
          const { keyword, data, schemaCode } = cxt;
          const op = keyword === "maxProperties" ? codegen_1.operators.GT : codegen_1.operators.LT;
          cxt.fail$data((0, codegen_1._)`Object.keys(${data}).length ${op} ${schemaCode}`);
        }
      };
      exports.default = def;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/required.js
  var require_required = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/required.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var code_1 = require_code2();
      var codegen_1 = require_codegen();
      var util_1 = require_util();
      var error = {
        message: ({ params: { missingProperty } }) => (0, codegen_1.str)`must have required property '${missingProperty}'`,
        params: ({ params: { missingProperty } }) => (0, codegen_1._)`{missingProperty: ${missingProperty}}`
      };
      var def = {
        keyword: "required",
        type: "object",
        schemaType: "array",
        $data: true,
        error,
        code(cxt) {
          const { gen, schema: schema4, schemaCode, data, $data, it } = cxt;
          const { opts } = it;
          if (!$data && schema4.length === 0)
            return;
          const useLoop = schema4.length >= opts.loopRequired;
          if (it.allErrors)
            allErrorsMode();
          else
            exitOnErrorMode();
          if (opts.strictRequired) {
            const props = cxt.parentSchema.properties;
            const { definedProperties } = cxt.it;
            for (const requiredKey of schema4) {
              if ((props === null || props === void 0 ? void 0 : props[requiredKey]) === void 0 && !definedProperties.has(requiredKey)) {
                const schemaPath = it.schemaEnv.baseId + it.errSchemaPath;
                const msg = `required property "${requiredKey}" is not defined at "${schemaPath}" (strictRequired)`;
                (0, util_1.checkStrictMode)(it, msg, it.opts.strictRequired);
              }
            }
          }
          function allErrorsMode() {
            if (useLoop || $data) {
              cxt.block$data(codegen_1.nil, loopAllRequired);
            } else {
              for (const prop of schema4) {
                (0, code_1.checkReportMissingProp)(cxt, prop);
              }
            }
          }
          function exitOnErrorMode() {
            const missing = gen.let("missing");
            if (useLoop || $data) {
              const valid = gen.let("valid", true);
              cxt.block$data(valid, () => loopUntilMissing(missing, valid));
              cxt.ok(valid);
            } else {
              gen.if((0, code_1.checkMissingProp)(cxt, schema4, missing));
              (0, code_1.reportMissingProp)(cxt, missing);
              gen.else();
            }
          }
          function loopAllRequired() {
            gen.forOf("prop", schemaCode, (prop) => {
              cxt.setParams({ missingProperty: prop });
              gen.if((0, code_1.noPropertyInData)(gen, data, prop, opts.ownProperties), () => cxt.error());
            });
          }
          function loopUntilMissing(missing, valid) {
            cxt.setParams({ missingProperty: missing });
            gen.forOf(missing, schemaCode, () => {
              gen.assign(valid, (0, code_1.propertyInData)(gen, data, missing, opts.ownProperties));
              gen.if((0, codegen_1.not)(valid), () => {
                cxt.error();
                gen.break();
              });
            }, codegen_1.nil);
          }
        }
      };
      exports.default = def;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/limitItems.js
  var require_limitItems = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/limitItems.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var codegen_1 = require_codegen();
      var error = {
        message({ keyword, schemaCode }) {
          const comp = keyword === "maxItems" ? "more" : "fewer";
          return (0, codegen_1.str)`must NOT have ${comp} than ${schemaCode} items`;
        },
        params: ({ schemaCode }) => (0, codegen_1._)`{limit: ${schemaCode}}`
      };
      var def = {
        keyword: ["maxItems", "minItems"],
        type: "array",
        schemaType: "number",
        $data: true,
        error,
        code(cxt) {
          const { keyword, data, schemaCode } = cxt;
          const op = keyword === "maxItems" ? codegen_1.operators.GT : codegen_1.operators.LT;
          cxt.fail$data((0, codegen_1._)`${data}.length ${op} ${schemaCode}`);
        }
      };
      exports.default = def;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/runtime/equal.js
  var require_equal = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/runtime/equal.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var equal = require_fast_deep_equal();
      equal.code = 'require("ajv/dist/runtime/equal").default';
      exports.default = equal;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/uniqueItems.js
  var require_uniqueItems = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/uniqueItems.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var dataType_1 = require_dataType();
      var codegen_1 = require_codegen();
      var util_1 = require_util();
      var equal_1 = require_equal();
      var error = {
        message: ({ params: { i, j } }) => (0, codegen_1.str)`must NOT have duplicate items (items ## ${j} and ${i} are identical)`,
        params: ({ params: { i, j } }) => (0, codegen_1._)`{i: ${i}, j: ${j}}`
      };
      var def = {
        keyword: "uniqueItems",
        type: "array",
        schemaType: "boolean",
        $data: true,
        error,
        code(cxt) {
          const { gen, data, $data, schema: schema4, parentSchema, schemaCode, it } = cxt;
          if (!$data && !schema4)
            return;
          const valid = gen.let("valid");
          const itemTypes = parentSchema.items ? (0, dataType_1.getSchemaTypes)(parentSchema.items) : [];
          cxt.block$data(valid, validateUniqueItems, (0, codegen_1._)`${schemaCode} === false`);
          cxt.ok(valid);
          function validateUniqueItems() {
            const i = gen.let("i", (0, codegen_1._)`${data}.length`);
            const j = gen.let("j");
            cxt.setParams({ i, j });
            gen.assign(valid, true);
            gen.if((0, codegen_1._)`${i} > 1`, () => (canOptimize() ? loopN : loopN2)(i, j));
          }
          function canOptimize() {
            return itemTypes.length > 0 && !itemTypes.some((t) => t === "object" || t === "array");
          }
          function loopN(i, j) {
            const item = gen.name("item");
            const wrongType = (0, dataType_1.checkDataTypes)(itemTypes, item, it.opts.strictNumbers, dataType_1.DataType.Wrong);
            const indices = gen.const("indices", (0, codegen_1._)`{}`);
            gen.for((0, codegen_1._)`;${i}--;`, () => {
              gen.let(item, (0, codegen_1._)`${data}[${i}]`);
              gen.if(wrongType, (0, codegen_1._)`continue`);
              if (itemTypes.length > 1)
                gen.if((0, codegen_1._)`typeof ${item} == "string"`, (0, codegen_1._)`${item} += "_"`);
              gen.if((0, codegen_1._)`typeof ${indices}[${item}] == "number"`, () => {
                gen.assign(j, (0, codegen_1._)`${indices}[${item}]`);
                cxt.error();
                gen.assign(valid, false).break();
              }).code((0, codegen_1._)`${indices}[${item}] = ${i}`);
            });
          }
          function loopN2(i, j) {
            const eql = (0, util_1.useFunc)(gen, equal_1.default);
            const outer = gen.name("outer");
            gen.label(outer).for((0, codegen_1._)`;${i}--;`, () => gen.for((0, codegen_1._)`${j} = ${i}; ${j}--;`, () => gen.if((0, codegen_1._)`${eql}(${data}[${i}], ${data}[${j}])`, () => {
              cxt.error();
              gen.assign(valid, false).break(outer);
            })));
          }
        }
      };
      exports.default = def;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/const.js
  var require_const = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/const.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var codegen_1 = require_codegen();
      var util_1 = require_util();
      var equal_1 = require_equal();
      var error = {
        message: "must be equal to constant",
        params: ({ schemaCode }) => (0, codegen_1._)`{allowedValue: ${schemaCode}}`
      };
      var def = {
        keyword: "const",
        $data: true,
        error,
        code(cxt) {
          const { gen, data, $data, schemaCode, schema: schema4 } = cxt;
          if ($data || schema4 && typeof schema4 == "object") {
            cxt.fail$data((0, codegen_1._)`!${(0, util_1.useFunc)(gen, equal_1.default)}(${data}, ${schemaCode})`);
          } else {
            cxt.fail((0, codegen_1._)`${schema4} !== ${data}`);
          }
        }
      };
      exports.default = def;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/enum.js
  var require_enum = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/enum.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var codegen_1 = require_codegen();
      var util_1 = require_util();
      var equal_1 = require_equal();
      var error = {
        message: "must be equal to one of the allowed values",
        params: ({ schemaCode }) => (0, codegen_1._)`{allowedValues: ${schemaCode}}`
      };
      var def = {
        keyword: "enum",
        schemaType: "array",
        $data: true,
        error,
        code(cxt) {
          const { gen, data, $data, schema: schema4, schemaCode, it } = cxt;
          if (!$data && schema4.length === 0)
            throw new Error("enum must have non-empty array");
          const useLoop = schema4.length >= it.opts.loopEnum;
          let eql;
          const getEql = () => eql !== null && eql !== void 0 ? eql : eql = (0, util_1.useFunc)(gen, equal_1.default);
          let valid;
          if (useLoop || $data) {
            valid = gen.let("valid");
            cxt.block$data(valid, loopEnum);
          } else {
            if (!Array.isArray(schema4))
              throw new Error("ajv implementation error");
            const vSchema = gen.const("vSchema", schemaCode);
            valid = (0, codegen_1.or)(...schema4.map((_x, i) => equalCode(vSchema, i)));
          }
          cxt.pass(valid);
          function loopEnum() {
            gen.assign(valid, false);
            gen.forOf("v", schemaCode, (v) => gen.if((0, codegen_1._)`${getEql()}(${data}, ${v})`, () => gen.assign(valid, true).break()));
          }
          function equalCode(vSchema, i) {
            const sch = schema4[i];
            return typeof sch === "object" && sch !== null ? (0, codegen_1._)`${getEql()}(${data}, ${vSchema}[${i}])` : (0, codegen_1._)`${data} === ${sch}`;
          }
        }
      };
      exports.default = def;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/index.js
  var require_validation = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/validation/index.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var limitNumber_1 = require_limitNumber();
      var multipleOf_1 = require_multipleOf();
      var limitLength_1 = require_limitLength();
      var pattern_1 = require_pattern();
      var limitProperties_1 = require_limitProperties();
      var required_1 = require_required();
      var limitItems_1 = require_limitItems();
      var uniqueItems_1 = require_uniqueItems();
      var const_1 = require_const();
      var enum_1 = require_enum();
      var validation = [
        // number
        limitNumber_1.default,
        multipleOf_1.default,
        // string
        limitLength_1.default,
        pattern_1.default,
        // object
        limitProperties_1.default,
        required_1.default,
        // array
        limitItems_1.default,
        uniqueItems_1.default,
        // any
        { keyword: "type", schemaType: ["string", "array"] },
        { keyword: "nullable", schemaType: "boolean" },
        const_1.default,
        enum_1.default
      ];
      exports.default = validation;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/additionalItems.js
  var require_additionalItems = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/additionalItems.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.validateAdditionalItems = void 0;
      var codegen_1 = require_codegen();
      var util_1 = require_util();
      var error = {
        message: ({ params: { len } }) => (0, codegen_1.str)`must NOT have more than ${len} items`,
        params: ({ params: { len } }) => (0, codegen_1._)`{limit: ${len}}`
      };
      var def = {
        keyword: "additionalItems",
        type: "array",
        schemaType: ["boolean", "object"],
        before: "uniqueItems",
        error,
        code(cxt) {
          const { parentSchema, it } = cxt;
          const { items } = parentSchema;
          if (!Array.isArray(items)) {
            (0, util_1.checkStrictMode)(it, '"additionalItems" is ignored when "items" is not an array of schemas');
            return;
          }
          validateAdditionalItems(cxt, items);
        }
      };
      function validateAdditionalItems(cxt, items) {
        const { gen, schema: schema4, data, keyword, it } = cxt;
        it.items = true;
        const len = gen.const("len", (0, codegen_1._)`${data}.length`);
        if (schema4 === false) {
          cxt.setParams({ len: items.length });
          cxt.pass((0, codegen_1._)`${len} <= ${items.length}`);
        } else if (typeof schema4 == "object" && !(0, util_1.alwaysValidSchema)(it, schema4)) {
          const valid = gen.var("valid", (0, codegen_1._)`${len} <= ${items.length}`);
          gen.if((0, codegen_1.not)(valid), () => validateItems(valid));
          cxt.ok(valid);
        }
        function validateItems(valid) {
          gen.forRange("i", items.length, len, (i) => {
            cxt.subschema({ keyword, dataProp: i, dataPropType: util_1.Type.Num }, valid);
            if (!it.allErrors)
              gen.if((0, codegen_1.not)(valid), () => gen.break());
          });
        }
      }
      exports.validateAdditionalItems = validateAdditionalItems;
      exports.default = def;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/items.js
  var require_items = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/items.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.validateTuple = void 0;
      var codegen_1 = require_codegen();
      var util_1 = require_util();
      var code_1 = require_code2();
      var def = {
        keyword: "items",
        type: "array",
        schemaType: ["object", "array", "boolean"],
        before: "uniqueItems",
        code(cxt) {
          const { schema: schema4, it } = cxt;
          if (Array.isArray(schema4))
            return validateTuple(cxt, "additionalItems", schema4);
          it.items = true;
          if ((0, util_1.alwaysValidSchema)(it, schema4))
            return;
          cxt.ok((0, code_1.validateArray)(cxt));
        }
      };
      function validateTuple(cxt, extraItems, schArr = cxt.schema) {
        const { gen, parentSchema, data, keyword, it } = cxt;
        checkStrictTuple(parentSchema);
        if (it.opts.unevaluated && schArr.length && it.items !== true) {
          it.items = util_1.mergeEvaluated.items(gen, schArr.length, it.items);
        }
        const valid = gen.name("valid");
        const len = gen.const("len", (0, codegen_1._)`${data}.length`);
        schArr.forEach((sch, i) => {
          if ((0, util_1.alwaysValidSchema)(it, sch))
            return;
          gen.if((0, codegen_1._)`${len} > ${i}`, () => cxt.subschema({
            keyword,
            schemaProp: i,
            dataProp: i
          }, valid));
          cxt.ok(valid);
        });
        function checkStrictTuple(sch) {
          const { opts, errSchemaPath } = it;
          const l = schArr.length;
          const fullTuple = l === sch.minItems && (l === sch.maxItems || sch[extraItems] === false);
          if (opts.strictTuples && !fullTuple) {
            const msg = `"${keyword}" is ${l}-tuple, but minItems or maxItems/${extraItems} are not specified or different at path "${errSchemaPath}"`;
            (0, util_1.checkStrictMode)(it, msg, opts.strictTuples);
          }
        }
      }
      exports.validateTuple = validateTuple;
      exports.default = def;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/prefixItems.js
  var require_prefixItems = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/prefixItems.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var items_1 = require_items();
      var def = {
        keyword: "prefixItems",
        type: "array",
        schemaType: ["array"],
        before: "uniqueItems",
        code: (cxt) => (0, items_1.validateTuple)(cxt, "items")
      };
      exports.default = def;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/items2020.js
  var require_items2020 = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/items2020.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var codegen_1 = require_codegen();
      var util_1 = require_util();
      var code_1 = require_code2();
      var additionalItems_1 = require_additionalItems();
      var error = {
        message: ({ params: { len } }) => (0, codegen_1.str)`must NOT have more than ${len} items`,
        params: ({ params: { len } }) => (0, codegen_1._)`{limit: ${len}}`
      };
      var def = {
        keyword: "items",
        type: "array",
        schemaType: ["object", "boolean"],
        before: "uniqueItems",
        error,
        code(cxt) {
          const { schema: schema4, parentSchema, it } = cxt;
          const { prefixItems } = parentSchema;
          it.items = true;
          if ((0, util_1.alwaysValidSchema)(it, schema4))
            return;
          if (prefixItems)
            (0, additionalItems_1.validateAdditionalItems)(cxt, prefixItems);
          else
            cxt.ok((0, code_1.validateArray)(cxt));
        }
      };
      exports.default = def;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/contains.js
  var require_contains = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/contains.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var codegen_1 = require_codegen();
      var util_1 = require_util();
      var error = {
        message: ({ params: { min, max } }) => max === void 0 ? (0, codegen_1.str)`must contain at least ${min} valid item(s)` : (0, codegen_1.str)`must contain at least ${min} and no more than ${max} valid item(s)`,
        params: ({ params: { min, max } }) => max === void 0 ? (0, codegen_1._)`{minContains: ${min}}` : (0, codegen_1._)`{minContains: ${min}, maxContains: ${max}}`
      };
      var def = {
        keyword: "contains",
        type: "array",
        schemaType: ["object", "boolean"],
        before: "uniqueItems",
        trackErrors: true,
        error,
        code(cxt) {
          const { gen, schema: schema4, parentSchema, data, it } = cxt;
          let min;
          let max;
          const { minContains, maxContains } = parentSchema;
          if (it.opts.next) {
            min = minContains === void 0 ? 1 : minContains;
            max = maxContains;
          } else {
            min = 1;
          }
          const len = gen.const("len", (0, codegen_1._)`${data}.length`);
          cxt.setParams({ min, max });
          if (max === void 0 && min === 0) {
            (0, util_1.checkStrictMode)(it, `"minContains" == 0 without "maxContains": "contains" keyword ignored`);
            return;
          }
          if (max !== void 0 && min > max) {
            (0, util_1.checkStrictMode)(it, `"minContains" > "maxContains" is always invalid`);
            cxt.fail();
            return;
          }
          if ((0, util_1.alwaysValidSchema)(it, schema4)) {
            let cond = (0, codegen_1._)`${len} >= ${min}`;
            if (max !== void 0)
              cond = (0, codegen_1._)`${cond} && ${len} <= ${max}`;
            cxt.pass(cond);
            return;
          }
          it.items = true;
          const valid = gen.name("valid");
          if (max === void 0 && min === 1) {
            validateItems(valid, () => gen.if(valid, () => gen.break()));
          } else if (min === 0) {
            gen.let(valid, true);
            if (max !== void 0)
              gen.if((0, codegen_1._)`${data}.length > 0`, validateItemsWithCount);
          } else {
            gen.let(valid, false);
            validateItemsWithCount();
          }
          cxt.result(valid, () => cxt.reset());
          function validateItemsWithCount() {
            const schValid = gen.name("_valid");
            const count = gen.let("count", 0);
            validateItems(schValid, () => gen.if(schValid, () => checkLimits(count)));
          }
          function validateItems(_valid, block) {
            gen.forRange("i", 0, len, (i) => {
              cxt.subschema({
                keyword: "contains",
                dataProp: i,
                dataPropType: util_1.Type.Num,
                compositeRule: true
              }, _valid);
              block();
            });
          }
          function checkLimits(count) {
            gen.code((0, codegen_1._)`${count}++`);
            if (max === void 0) {
              gen.if((0, codegen_1._)`${count} >= ${min}`, () => gen.assign(valid, true).break());
            } else {
              gen.if((0, codegen_1._)`${count} > ${max}`, () => gen.assign(valid, false).break());
              if (min === 1)
                gen.assign(valid, true);
              else
                gen.if((0, codegen_1._)`${count} >= ${min}`, () => gen.assign(valid, true));
            }
          }
        }
      };
      exports.default = def;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/dependencies.js
  var require_dependencies = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/dependencies.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.validateSchemaDeps = exports.validatePropertyDeps = exports.error = void 0;
      var codegen_1 = require_codegen();
      var util_1 = require_util();
      var code_1 = require_code2();
      exports.error = {
        message: ({ params: { property, depsCount, deps } }) => {
          const property_ies = depsCount === 1 ? "property" : "properties";
          return (0, codegen_1.str)`must have ${property_ies} ${deps} when property ${property} is present`;
        },
        params: ({ params: { property, depsCount, deps, missingProperty } }) => (0, codegen_1._)`{property: ${property},
    missingProperty: ${missingProperty},
    depsCount: ${depsCount},
    deps: ${deps}}`
        // TODO change to reference
      };
      var def = {
        keyword: "dependencies",
        type: "object",
        schemaType: "object",
        error: exports.error,
        code(cxt) {
          const [propDeps, schDeps] = splitDependencies(cxt);
          validatePropertyDeps(cxt, propDeps);
          validateSchemaDeps(cxt, schDeps);
        }
      };
      function splitDependencies({ schema: schema4 }) {
        const propertyDeps = {};
        const schemaDeps = {};
        for (const key in schema4) {
          if (key === "__proto__")
            continue;
          const deps = Array.isArray(schema4[key]) ? propertyDeps : schemaDeps;
          deps[key] = schema4[key];
        }
        return [propertyDeps, schemaDeps];
      }
      function validatePropertyDeps(cxt, propertyDeps = cxt.schema) {
        const { gen, data, it } = cxt;
        if (Object.keys(propertyDeps).length === 0)
          return;
        const missing = gen.let("missing");
        for (const prop in propertyDeps) {
          const deps = propertyDeps[prop];
          if (deps.length === 0)
            continue;
          const hasProperty = (0, code_1.propertyInData)(gen, data, prop, it.opts.ownProperties);
          cxt.setParams({
            property: prop,
            depsCount: deps.length,
            deps: deps.join(", ")
          });
          if (it.allErrors) {
            gen.if(hasProperty, () => {
              for (const depProp of deps) {
                (0, code_1.checkReportMissingProp)(cxt, depProp);
              }
            });
          } else {
            gen.if((0, codegen_1._)`${hasProperty} && (${(0, code_1.checkMissingProp)(cxt, deps, missing)})`);
            (0, code_1.reportMissingProp)(cxt, missing);
            gen.else();
          }
        }
      }
      exports.validatePropertyDeps = validatePropertyDeps;
      function validateSchemaDeps(cxt, schemaDeps = cxt.schema) {
        const { gen, data, keyword, it } = cxt;
        const valid = gen.name("valid");
        for (const prop in schemaDeps) {
          if ((0, util_1.alwaysValidSchema)(it, schemaDeps[prop]))
            continue;
          gen.if(
            (0, code_1.propertyInData)(gen, data, prop, it.opts.ownProperties),
            () => {
              const schCxt = cxt.subschema({ keyword, schemaProp: prop }, valid);
              cxt.mergeValidEvaluated(schCxt, valid);
            },
            () => gen.var(valid, true)
            // TODO var
          );
          cxt.ok(valid);
        }
      }
      exports.validateSchemaDeps = validateSchemaDeps;
      exports.default = def;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/propertyNames.js
  var require_propertyNames = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/propertyNames.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var codegen_1 = require_codegen();
      var util_1 = require_util();
      var error = {
        message: "property name must be valid",
        params: ({ params }) => (0, codegen_1._)`{propertyName: ${params.propertyName}}`
      };
      var def = {
        keyword: "propertyNames",
        type: "object",
        schemaType: ["object", "boolean"],
        error,
        code(cxt) {
          const { gen, schema: schema4, data, it } = cxt;
          if ((0, util_1.alwaysValidSchema)(it, schema4))
            return;
          const valid = gen.name("valid");
          gen.forIn("key", data, (key) => {
            cxt.setParams({ propertyName: key });
            cxt.subschema({
              keyword: "propertyNames",
              data: key,
              dataTypes: ["string"],
              propertyName: key,
              compositeRule: true
            }, valid);
            gen.if((0, codegen_1.not)(valid), () => {
              cxt.error(true);
              if (!it.allErrors)
                gen.break();
            });
          });
          cxt.ok(valid);
        }
      };
      exports.default = def;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/additionalProperties.js
  var require_additionalProperties = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/additionalProperties.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var code_1 = require_code2();
      var codegen_1 = require_codegen();
      var names_1 = require_names();
      var util_1 = require_util();
      var error = {
        message: "must NOT have additional properties",
        params: ({ params }) => (0, codegen_1._)`{additionalProperty: ${params.additionalProperty}}`
      };
      var def = {
        keyword: "additionalProperties",
        type: ["object"],
        schemaType: ["boolean", "object"],
        allowUndefined: true,
        trackErrors: true,
        error,
        code(cxt) {
          const { gen, schema: schema4, parentSchema, data, errsCount, it } = cxt;
          if (!errsCount)
            throw new Error("ajv implementation error");
          const { allErrors, opts } = it;
          it.props = true;
          if (opts.removeAdditional !== "all" && (0, util_1.alwaysValidSchema)(it, schema4))
            return;
          const props = (0, code_1.allSchemaProperties)(parentSchema.properties);
          const patProps = (0, code_1.allSchemaProperties)(parentSchema.patternProperties);
          checkAdditionalProperties();
          cxt.ok((0, codegen_1._)`${errsCount} === ${names_1.default.errors}`);
          function checkAdditionalProperties() {
            gen.forIn("key", data, (key) => {
              if (!props.length && !patProps.length)
                additionalPropertyCode(key);
              else
                gen.if(isAdditional(key), () => additionalPropertyCode(key));
            });
          }
          function isAdditional(key) {
            let definedProp;
            if (props.length > 8) {
              const propsSchema = (0, util_1.schemaRefOrVal)(it, parentSchema.properties, "properties");
              definedProp = (0, code_1.isOwnProperty)(gen, propsSchema, key);
            } else if (props.length) {
              definedProp = (0, codegen_1.or)(...props.map((p) => (0, codegen_1._)`${key} === ${p}`));
            } else {
              definedProp = codegen_1.nil;
            }
            if (patProps.length) {
              definedProp = (0, codegen_1.or)(definedProp, ...patProps.map((p) => (0, codegen_1._)`${(0, code_1.usePattern)(cxt, p)}.test(${key})`));
            }
            return (0, codegen_1.not)(definedProp);
          }
          function deleteAdditional(key) {
            gen.code((0, codegen_1._)`delete ${data}[${key}]`);
          }
          function additionalPropertyCode(key) {
            if (opts.removeAdditional === "all" || opts.removeAdditional && schema4 === false) {
              deleteAdditional(key);
              return;
            }
            if (schema4 === false) {
              cxt.setParams({ additionalProperty: key });
              cxt.error();
              if (!allErrors)
                gen.break();
              return;
            }
            if (typeof schema4 == "object" && !(0, util_1.alwaysValidSchema)(it, schema4)) {
              const valid = gen.name("valid");
              if (opts.removeAdditional === "failing") {
                applyAdditionalSchema(key, valid, false);
                gen.if((0, codegen_1.not)(valid), () => {
                  cxt.reset();
                  deleteAdditional(key);
                });
              } else {
                applyAdditionalSchema(key, valid);
                if (!allErrors)
                  gen.if((0, codegen_1.not)(valid), () => gen.break());
              }
            }
          }
          function applyAdditionalSchema(key, valid, errors) {
            const subschema = {
              keyword: "additionalProperties",
              dataProp: key,
              dataPropType: util_1.Type.Str
            };
            if (errors === false) {
              Object.assign(subschema, {
                compositeRule: true,
                createErrors: false,
                allErrors: false
              });
            }
            cxt.subschema(subschema, valid);
          }
        }
      };
      exports.default = def;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/properties.js
  var require_properties = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/properties.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var validate_1 = require_validate();
      var code_1 = require_code2();
      var util_1 = require_util();
      var additionalProperties_1 = require_additionalProperties();
      var def = {
        keyword: "properties",
        type: "object",
        schemaType: "object",
        code(cxt) {
          const { gen, schema: schema4, parentSchema, data, it } = cxt;
          if (it.opts.removeAdditional === "all" && parentSchema.additionalProperties === void 0) {
            additionalProperties_1.default.code(new validate_1.KeywordCxt(it, additionalProperties_1.default, "additionalProperties"));
          }
          const allProps = (0, code_1.allSchemaProperties)(schema4);
          for (const prop of allProps) {
            it.definedProperties.add(prop);
          }
          if (it.opts.unevaluated && allProps.length && it.props !== true) {
            it.props = util_1.mergeEvaluated.props(gen, (0, util_1.toHash)(allProps), it.props);
          }
          const properties = allProps.filter((p) => !(0, util_1.alwaysValidSchema)(it, schema4[p]));
          if (properties.length === 0)
            return;
          const valid = gen.name("valid");
          for (const prop of properties) {
            if (hasDefault(prop)) {
              applyPropertySchema(prop);
            } else {
              gen.if((0, code_1.propertyInData)(gen, data, prop, it.opts.ownProperties));
              applyPropertySchema(prop);
              if (!it.allErrors)
                gen.else().var(valid, true);
              gen.endIf();
            }
            cxt.it.definedProperties.add(prop);
            cxt.ok(valid);
          }
          function hasDefault(prop) {
            return it.opts.useDefaults && !it.compositeRule && schema4[prop].default !== void 0;
          }
          function applyPropertySchema(prop) {
            cxt.subschema({
              keyword: "properties",
              schemaProp: prop,
              dataProp: prop
            }, valid);
          }
        }
      };
      exports.default = def;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/patternProperties.js
  var require_patternProperties = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/patternProperties.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var code_1 = require_code2();
      var codegen_1 = require_codegen();
      var util_1 = require_util();
      var util_2 = require_util();
      var def = {
        keyword: "patternProperties",
        type: "object",
        schemaType: "object",
        code(cxt) {
          const { gen, schema: schema4, data, parentSchema, it } = cxt;
          const { opts } = it;
          const patterns = (0, code_1.allSchemaProperties)(schema4);
          const alwaysValidPatterns = patterns.filter((p) => (0, util_1.alwaysValidSchema)(it, schema4[p]));
          if (patterns.length === 0 || alwaysValidPatterns.length === patterns.length && (!it.opts.unevaluated || it.props === true)) {
            return;
          }
          const checkProperties = opts.strictSchema && !opts.allowMatchingProperties && parentSchema.properties;
          const valid = gen.name("valid");
          if (it.props !== true && !(it.props instanceof codegen_1.Name)) {
            it.props = (0, util_2.evaluatedPropsToName)(gen, it.props);
          }
          const { props } = it;
          validatePatternProperties();
          function validatePatternProperties() {
            for (const pat of patterns) {
              if (checkProperties)
                checkMatchingProperties(pat);
              if (it.allErrors) {
                validateProperties(pat);
              } else {
                gen.var(valid, true);
                validateProperties(pat);
                gen.if(valid);
              }
            }
          }
          function checkMatchingProperties(pat) {
            for (const prop in checkProperties) {
              if (new RegExp(pat).test(prop)) {
                (0, util_1.checkStrictMode)(it, `property ${prop} matches pattern ${pat} (use allowMatchingProperties)`);
              }
            }
          }
          function validateProperties(pat) {
            gen.forIn("key", data, (key) => {
              gen.if((0, codegen_1._)`${(0, code_1.usePattern)(cxt, pat)}.test(${key})`, () => {
                const alwaysValid = alwaysValidPatterns.includes(pat);
                if (!alwaysValid) {
                  cxt.subschema({
                    keyword: "patternProperties",
                    schemaProp: pat,
                    dataProp: key,
                    dataPropType: util_2.Type.Str
                  }, valid);
                }
                if (it.opts.unevaluated && props !== true) {
                  gen.assign((0, codegen_1._)`${props}[${key}]`, true);
                } else if (!alwaysValid && !it.allErrors) {
                  gen.if((0, codegen_1.not)(valid), () => gen.break());
                }
              });
            });
          }
        }
      };
      exports.default = def;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/not.js
  var require_not = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/not.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var util_1 = require_util();
      var def = {
        keyword: "not",
        schemaType: ["object", "boolean"],
        trackErrors: true,
        code(cxt) {
          const { gen, schema: schema4, it } = cxt;
          if ((0, util_1.alwaysValidSchema)(it, schema4)) {
            cxt.fail();
            return;
          }
          const valid = gen.name("valid");
          cxt.subschema({
            keyword: "not",
            compositeRule: true,
            createErrors: false,
            allErrors: false
          }, valid);
          cxt.failResult(valid, () => cxt.reset(), () => cxt.error());
        },
        error: { message: "must NOT be valid" }
      };
      exports.default = def;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/anyOf.js
  var require_anyOf = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/anyOf.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var code_1 = require_code2();
      var def = {
        keyword: "anyOf",
        schemaType: "array",
        trackErrors: true,
        code: code_1.validateUnion,
        error: { message: "must match a schema in anyOf" }
      };
      exports.default = def;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/oneOf.js
  var require_oneOf = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/oneOf.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var codegen_1 = require_codegen();
      var util_1 = require_util();
      var error = {
        message: "must match exactly one schema in oneOf",
        params: ({ params }) => (0, codegen_1._)`{passingSchemas: ${params.passing}}`
      };
      var def = {
        keyword: "oneOf",
        schemaType: "array",
        trackErrors: true,
        error,
        code(cxt) {
          const { gen, schema: schema4, parentSchema, it } = cxt;
          if (!Array.isArray(schema4))
            throw new Error("ajv implementation error");
          if (it.opts.discriminator && parentSchema.discriminator)
            return;
          const schArr = schema4;
          const valid = gen.let("valid", false);
          const passing = gen.let("passing", null);
          const schValid = gen.name("_valid");
          cxt.setParams({ passing });
          gen.block(validateOneOf);
          cxt.result(valid, () => cxt.reset(), () => cxt.error(true));
          function validateOneOf() {
            schArr.forEach((sch, i) => {
              let schCxt;
              if ((0, util_1.alwaysValidSchema)(it, sch)) {
                gen.var(schValid, true);
              } else {
                schCxt = cxt.subschema({
                  keyword: "oneOf",
                  schemaProp: i,
                  compositeRule: true
                }, schValid);
              }
              if (i > 0) {
                gen.if((0, codegen_1._)`${schValid} && ${valid}`).assign(valid, false).assign(passing, (0, codegen_1._)`[${passing}, ${i}]`).else();
              }
              gen.if(schValid, () => {
                gen.assign(valid, true);
                gen.assign(passing, i);
                if (schCxt)
                  cxt.mergeEvaluated(schCxt, codegen_1.Name);
              });
            });
          }
        }
      };
      exports.default = def;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/allOf.js
  var require_allOf = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/allOf.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var util_1 = require_util();
      var def = {
        keyword: "allOf",
        schemaType: "array",
        code(cxt) {
          const { gen, schema: schema4, it } = cxt;
          if (!Array.isArray(schema4))
            throw new Error("ajv implementation error");
          const valid = gen.name("valid");
          schema4.forEach((sch, i) => {
            if ((0, util_1.alwaysValidSchema)(it, sch))
              return;
            const schCxt = cxt.subschema({ keyword: "allOf", schemaProp: i }, valid);
            cxt.ok(valid);
            cxt.mergeEvaluated(schCxt);
          });
        }
      };
      exports.default = def;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/if.js
  var require_if = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/if.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var codegen_1 = require_codegen();
      var util_1 = require_util();
      var error = {
        message: ({ params }) => (0, codegen_1.str)`must match "${params.ifClause}" schema`,
        params: ({ params }) => (0, codegen_1._)`{failingKeyword: ${params.ifClause}}`
      };
      var def = {
        keyword: "if",
        schemaType: ["object", "boolean"],
        trackErrors: true,
        error,
        code(cxt) {
          const { gen, parentSchema, it } = cxt;
          if (parentSchema.then === void 0 && parentSchema.else === void 0) {
            (0, util_1.checkStrictMode)(it, '"if" without "then" and "else" is ignored');
          }
          const hasThen = hasSchema(it, "then");
          const hasElse = hasSchema(it, "else");
          if (!hasThen && !hasElse)
            return;
          const valid = gen.let("valid", true);
          const schValid = gen.name("_valid");
          validateIf();
          cxt.reset();
          if (hasThen && hasElse) {
            const ifClause = gen.let("ifClause");
            cxt.setParams({ ifClause });
            gen.if(schValid, validateClause("then", ifClause), validateClause("else", ifClause));
          } else if (hasThen) {
            gen.if(schValid, validateClause("then"));
          } else {
            gen.if((0, codegen_1.not)(schValid), validateClause("else"));
          }
          cxt.pass(valid, () => cxt.error(true));
          function validateIf() {
            const schCxt = cxt.subschema({
              keyword: "if",
              compositeRule: true,
              createErrors: false,
              allErrors: false
            }, schValid);
            cxt.mergeEvaluated(schCxt);
          }
          function validateClause(keyword, ifClause) {
            return () => {
              const schCxt = cxt.subschema({ keyword }, schValid);
              gen.assign(valid, schValid);
              cxt.mergeValidEvaluated(schCxt, valid);
              if (ifClause)
                gen.assign(ifClause, (0, codegen_1._)`${keyword}`);
              else
                cxt.setParams({ ifClause: keyword });
            };
          }
        }
      };
      function hasSchema(it, keyword) {
        const schema4 = it.schema[keyword];
        return schema4 !== void 0 && !(0, util_1.alwaysValidSchema)(it, schema4);
      }
      exports.default = def;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/thenElse.js
  var require_thenElse = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/thenElse.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var util_1 = require_util();
      var def = {
        keyword: ["then", "else"],
        schemaType: ["object", "boolean"],
        code({ keyword, parentSchema, it }) {
          if (parentSchema.if === void 0)
            (0, util_1.checkStrictMode)(it, `"${keyword}" without "if" is ignored`);
        }
      };
      exports.default = def;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/index.js
  var require_applicator = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/applicator/index.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var additionalItems_1 = require_additionalItems();
      var prefixItems_1 = require_prefixItems();
      var items_1 = require_items();
      var items2020_1 = require_items2020();
      var contains_1 = require_contains();
      var dependencies_1 = require_dependencies();
      var propertyNames_1 = require_propertyNames();
      var additionalProperties_1 = require_additionalProperties();
      var properties_1 = require_properties();
      var patternProperties_1 = require_patternProperties();
      var not_1 = require_not();
      var anyOf_1 = require_anyOf();
      var oneOf_1 = require_oneOf();
      var allOf_1 = require_allOf();
      var if_1 = require_if();
      var thenElse_1 = require_thenElse();
      function getApplicator(draft2020 = false) {
        const applicator = [
          // any
          not_1.default,
          anyOf_1.default,
          oneOf_1.default,
          allOf_1.default,
          if_1.default,
          thenElse_1.default,
          // object
          propertyNames_1.default,
          additionalProperties_1.default,
          dependencies_1.default,
          properties_1.default,
          patternProperties_1.default
        ];
        if (draft2020)
          applicator.push(prefixItems_1.default, items2020_1.default);
        else
          applicator.push(additionalItems_1.default, items_1.default);
        applicator.push(contains_1.default);
        return applicator;
      }
      exports.default = getApplicator;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/format/format.js
  var require_format = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/format/format.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var codegen_1 = require_codegen();
      var error = {
        message: ({ schemaCode }) => (0, codegen_1.str)`must match format "${schemaCode}"`,
        params: ({ schemaCode }) => (0, codegen_1._)`{format: ${schemaCode}}`
      };
      var def = {
        keyword: "format",
        type: ["number", "string"],
        schemaType: "string",
        $data: true,
        error,
        code(cxt, ruleType) {
          const { gen, data, $data, schema: schema4, schemaCode, it } = cxt;
          const { opts, errSchemaPath, schemaEnv, self } = it;
          if (!opts.validateFormats)
            return;
          if ($data)
            validate$DataFormat();
          else
            validateFormat();
          function validate$DataFormat() {
            const fmts = gen.scopeValue("formats", {
              ref: self.formats,
              code: opts.code.formats
            });
            const fDef = gen.const("fDef", (0, codegen_1._)`${fmts}[${schemaCode}]`);
            const fType = gen.let("fType");
            const format = gen.let("format");
            gen.if((0, codegen_1._)`typeof ${fDef} == "object" && !(${fDef} instanceof RegExp)`, () => gen.assign(fType, (0, codegen_1._)`${fDef}.type || "string"`).assign(format, (0, codegen_1._)`${fDef}.validate`), () => gen.assign(fType, (0, codegen_1._)`"string"`).assign(format, fDef));
            cxt.fail$data((0, codegen_1.or)(unknownFmt(), invalidFmt()));
            function unknownFmt() {
              if (opts.strictSchema === false)
                return codegen_1.nil;
              return (0, codegen_1._)`${schemaCode} && !${format}`;
            }
            function invalidFmt() {
              const callFormat = schemaEnv.$async ? (0, codegen_1._)`(${fDef}.async ? await ${format}(${data}) : ${format}(${data}))` : (0, codegen_1._)`${format}(${data})`;
              const validData = (0, codegen_1._)`(typeof ${format} == "function" ? ${callFormat} : ${format}.test(${data}))`;
              return (0, codegen_1._)`${format} && ${format} !== true && ${fType} === ${ruleType} && !${validData}`;
            }
          }
          function validateFormat() {
            const formatDef = self.formats[schema4];
            if (!formatDef) {
              unknownFormat();
              return;
            }
            if (formatDef === true)
              return;
            const [fmtType, format, fmtRef] = getFormat(formatDef);
            if (fmtType === ruleType)
              cxt.pass(validCondition());
            function unknownFormat() {
              if (opts.strictSchema === false) {
                self.logger.warn(unknownMsg());
                return;
              }
              throw new Error(unknownMsg());
              function unknownMsg() {
                return `unknown format "${schema4}" ignored in schema at path "${errSchemaPath}"`;
              }
            }
            function getFormat(fmtDef) {
              const code = fmtDef instanceof RegExp ? (0, codegen_1.regexpCode)(fmtDef) : opts.code.formats ? (0, codegen_1._)`${opts.code.formats}${(0, codegen_1.getProperty)(schema4)}` : void 0;
              const fmt = gen.scopeValue("formats", { key: schema4, ref: fmtDef, code });
              if (typeof fmtDef == "object" && !(fmtDef instanceof RegExp)) {
                return [fmtDef.type || "string", fmtDef.validate, (0, codegen_1._)`${fmt}.validate`];
              }
              return ["string", fmtDef, fmt];
            }
            function validCondition() {
              if (typeof formatDef == "object" && !(formatDef instanceof RegExp) && formatDef.async) {
                if (!schemaEnv.$async)
                  throw new Error("async format in sync schema");
                return (0, codegen_1._)`await ${fmtRef}(${data})`;
              }
              return typeof format == "function" ? (0, codegen_1._)`${fmtRef}(${data})` : (0, codegen_1._)`${fmtRef}.test(${data})`;
            }
          }
        }
      };
      exports.default = def;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/format/index.js
  var require_format2 = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/format/index.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var format_1 = require_format();
      var format = [format_1.default];
      exports.default = format;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/metadata.js
  var require_metadata = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/metadata.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.contentVocabulary = exports.metadataVocabulary = void 0;
      exports.metadataVocabulary = [
        "title",
        "description",
        "default",
        "deprecated",
        "readOnly",
        "writeOnly",
        "examples"
      ];
      exports.contentVocabulary = [
        "contentMediaType",
        "contentEncoding",
        "contentSchema"
      ];
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/draft7.js
  var require_draft7 = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/draft7.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var core_1 = require_core2();
      var validation_1 = require_validation();
      var applicator_1 = require_applicator();
      var format_1 = require_format2();
      var metadata_1 = require_metadata();
      var draft7Vocabularies = [
        core_1.default,
        validation_1.default,
        (0, applicator_1.default)(),
        format_1.default,
        metadata_1.metadataVocabulary,
        metadata_1.contentVocabulary
      ];
      exports.default = draft7Vocabularies;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/discriminator/types.js
  var require_types = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/discriminator/types.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.DiscrError = void 0;
      var DiscrError;
      (function(DiscrError2) {
        DiscrError2["Tag"] = "tag";
        DiscrError2["Mapping"] = "mapping";
      })(DiscrError || (exports.DiscrError = DiscrError = {}));
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/discriminator/index.js
  var require_discriminator = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/vocabularies/discriminator/index.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var codegen_1 = require_codegen();
      var types_1 = require_types();
      var compile_1 = require_compile();
      var ref_error_1 = require_ref_error();
      var util_1 = require_util();
      var error = {
        message: ({ params: { discrError, tagName } }) => discrError === types_1.DiscrError.Tag ? `tag "${tagName}" must be string` : `value of tag "${tagName}" must be in oneOf`,
        params: ({ params: { discrError, tag, tagName } }) => (0, codegen_1._)`{error: ${discrError}, tag: ${tagName}, tagValue: ${tag}}`
      };
      var def = {
        keyword: "discriminator",
        type: "object",
        schemaType: "object",
        error,
        code(cxt) {
          const { gen, data, schema: schema4, parentSchema, it } = cxt;
          const { oneOf } = parentSchema;
          if (!it.opts.discriminator) {
            throw new Error("discriminator: requires discriminator option");
          }
          const tagName = schema4.propertyName;
          if (typeof tagName != "string")
            throw new Error("discriminator: requires propertyName");
          if (schema4.mapping)
            throw new Error("discriminator: mapping is not supported");
          if (!oneOf)
            throw new Error("discriminator: requires oneOf keyword");
          const valid = gen.let("valid", false);
          const tag = gen.const("tag", (0, codegen_1._)`${data}${(0, codegen_1.getProperty)(tagName)}`);
          gen.if((0, codegen_1._)`typeof ${tag} == "string"`, () => validateMapping(), () => cxt.error(false, { discrError: types_1.DiscrError.Tag, tag, tagName }));
          cxt.ok(valid);
          function validateMapping() {
            const mapping = getMapping();
            gen.if(false);
            for (const tagValue in mapping) {
              gen.elseIf((0, codegen_1._)`${tag} === ${tagValue}`);
              gen.assign(valid, applyTagSchema(mapping[tagValue]));
            }
            gen.else();
            cxt.error(false, { discrError: types_1.DiscrError.Mapping, tag, tagName });
            gen.endIf();
          }
          function applyTagSchema(schemaProp) {
            const _valid = gen.name("valid");
            const schCxt = cxt.subschema({ keyword: "oneOf", schemaProp }, _valid);
            cxt.mergeEvaluated(schCxt, codegen_1.Name);
            return _valid;
          }
          function getMapping() {
            var _a;
            const oneOfMapping = {};
            const topRequired = hasRequired(parentSchema);
            let tagRequired = true;
            for (let i = 0; i < oneOf.length; i++) {
              let sch = oneOf[i];
              if ((sch === null || sch === void 0 ? void 0 : sch.$ref) && !(0, util_1.schemaHasRulesButRef)(sch, it.self.RULES)) {
                const ref = sch.$ref;
                sch = compile_1.resolveRef.call(it.self, it.schemaEnv.root, it.baseId, ref);
                if (sch instanceof compile_1.SchemaEnv)
                  sch = sch.schema;
                if (sch === void 0)
                  throw new ref_error_1.default(it.opts.uriResolver, it.baseId, ref);
              }
              const propSch = (_a = sch === null || sch === void 0 ? void 0 : sch.properties) === null || _a === void 0 ? void 0 : _a[tagName];
              if (typeof propSch != "object") {
                throw new Error(`discriminator: oneOf subschemas (or referenced schemas) must have "properties/${tagName}"`);
              }
              tagRequired = tagRequired && (topRequired || hasRequired(sch));
              addMappings(propSch, i);
            }
            if (!tagRequired)
              throw new Error(`discriminator: "${tagName}" must be required`);
            return oneOfMapping;
            function hasRequired({ required }) {
              return Array.isArray(required) && required.includes(tagName);
            }
            function addMappings(sch, i) {
              if (sch.const) {
                addMapping(sch.const, i);
              } else if (sch.enum) {
                for (const tagValue of sch.enum) {
                  addMapping(tagValue, i);
                }
              } else {
                throw new Error(`discriminator: "properties/${tagName}" must have "const" or "enum"`);
              }
            }
            function addMapping(tagValue, i) {
              if (typeof tagValue != "string" || tagValue in oneOfMapping) {
                throw new Error(`discriminator: "${tagName}" values must be unique strings`);
              }
              oneOfMapping[tagValue] = i;
            }
          }
        }
      };
      exports.default = def;
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/refs/json-schema-draft-07.json
  var require_json_schema_draft_07 = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/refs/json-schema-draft-07.json"(exports, module) {
      module.exports = {
        $schema: "http://json-schema.org/draft-07/schema#",
        $id: "http://json-schema.org/draft-07/schema#",
        title: "Core schema meta-schema",
        definitions: {
          schemaArray: {
            type: "array",
            minItems: 1,
            items: { $ref: "#" }
          },
          nonNegativeInteger: {
            type: "integer",
            minimum: 0
          },
          nonNegativeIntegerDefault0: {
            allOf: [{ $ref: "#/definitions/nonNegativeInteger" }, { default: 0 }]
          },
          simpleTypes: {
            enum: ["array", "boolean", "integer", "null", "number", "object", "string"]
          },
          stringArray: {
            type: "array",
            items: { type: "string" },
            uniqueItems: true,
            default: []
          }
        },
        type: ["object", "boolean"],
        properties: {
          $id: {
            type: "string",
            format: "uri-reference"
          },
          $schema: {
            type: "string",
            format: "uri"
          },
          $ref: {
            type: "string",
            format: "uri-reference"
          },
          $comment: {
            type: "string"
          },
          title: {
            type: "string"
          },
          description: {
            type: "string"
          },
          default: true,
          readOnly: {
            type: "boolean",
            default: false
          },
          examples: {
            type: "array",
            items: true
          },
          multipleOf: {
            type: "number",
            exclusiveMinimum: 0
          },
          maximum: {
            type: "number"
          },
          exclusiveMaximum: {
            type: "number"
          },
          minimum: {
            type: "number"
          },
          exclusiveMinimum: {
            type: "number"
          },
          maxLength: { $ref: "#/definitions/nonNegativeInteger" },
          minLength: { $ref: "#/definitions/nonNegativeIntegerDefault0" },
          pattern: {
            type: "string",
            format: "regex"
          },
          additionalItems: { $ref: "#" },
          items: {
            anyOf: [{ $ref: "#" }, { $ref: "#/definitions/schemaArray" }],
            default: true
          },
          maxItems: { $ref: "#/definitions/nonNegativeInteger" },
          minItems: { $ref: "#/definitions/nonNegativeIntegerDefault0" },
          uniqueItems: {
            type: "boolean",
            default: false
          },
          contains: { $ref: "#" },
          maxProperties: { $ref: "#/definitions/nonNegativeInteger" },
          minProperties: { $ref: "#/definitions/nonNegativeIntegerDefault0" },
          required: { $ref: "#/definitions/stringArray" },
          additionalProperties: { $ref: "#" },
          definitions: {
            type: "object",
            additionalProperties: { $ref: "#" },
            default: {}
          },
          properties: {
            type: "object",
            additionalProperties: { $ref: "#" },
            default: {}
          },
          patternProperties: {
            type: "object",
            additionalProperties: { $ref: "#" },
            propertyNames: { format: "regex" },
            default: {}
          },
          dependencies: {
            type: "object",
            additionalProperties: {
              anyOf: [{ $ref: "#" }, { $ref: "#/definitions/stringArray" }]
            }
          },
          propertyNames: { $ref: "#" },
          const: true,
          enum: {
            type: "array",
            items: true,
            minItems: 1,
            uniqueItems: true
          },
          type: {
            anyOf: [
              { $ref: "#/definitions/simpleTypes" },
              {
                type: "array",
                items: { $ref: "#/definitions/simpleTypes" },
                minItems: 1,
                uniqueItems: true
              }
            ]
          },
          format: { type: "string" },
          contentMediaType: { type: "string" },
          contentEncoding: { type: "string" },
          if: { $ref: "#" },
          then: { $ref: "#" },
          else: { $ref: "#" },
          allOf: { $ref: "#/definitions/schemaArray" },
          anyOf: { $ref: "#/definitions/schemaArray" },
          oneOf: { $ref: "#/definitions/schemaArray" },
          not: { $ref: "#" }
        },
        default: true
      };
    }
  });

  // redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/ajv.js
  var require_ajv = __commonJS({
    "redprompt/node_modules/.pnpm/ajv@8.20.0/node_modules/ajv/dist/ajv.js"(exports, module) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.MissingRefError = exports.ValidationError = exports.CodeGen = exports.Name = exports.nil = exports.stringify = exports.str = exports._ = exports.KeywordCxt = exports.Ajv = void 0;
      var core_1 = require_core();
      var draft7_1 = require_draft7();
      var discriminator_1 = require_discriminator();
      var draft7MetaSchema = require_json_schema_draft_07();
      var META_SUPPORT_DATA = ["/properties"];
      var META_SCHEMA_ID = "http://json-schema.org/draft-07/schema";
      var Ajv2 = class extends core_1.default {
        _addVocabularies() {
          super._addVocabularies();
          draft7_1.default.forEach((v) => this.addVocabulary(v));
          if (this.opts.discriminator)
            this.addKeyword(discriminator_1.default);
        }
        _addDefaultMetaSchema() {
          super._addDefaultMetaSchema();
          if (!this.opts.meta)
            return;
          const metaSchema = this.opts.$data ? this.$dataMetaSchema(draft7MetaSchema, META_SUPPORT_DATA) : draft7MetaSchema;
          this.addMetaSchema(metaSchema, META_SCHEMA_ID, false);
          this.refs["http://json-schema.org/schema"] = META_SCHEMA_ID;
        }
        defaultMeta() {
          return this.opts.defaultMeta = super.defaultMeta() || (this.getSchema(META_SCHEMA_ID) ? META_SCHEMA_ID : void 0);
        }
      };
      exports.Ajv = Ajv2;
      module.exports = exports = Ajv2;
      module.exports.Ajv = Ajv2;
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.default = Ajv2;
      var validate_1 = require_validate();
      Object.defineProperty(exports, "KeywordCxt", { enumerable: true, get: function() {
        return validate_1.KeywordCxt;
      } });
      var codegen_1 = require_codegen();
      Object.defineProperty(exports, "_", { enumerable: true, get: function() {
        return codegen_1._;
      } });
      Object.defineProperty(exports, "str", { enumerable: true, get: function() {
        return codegen_1.str;
      } });
      Object.defineProperty(exports, "stringify", { enumerable: true, get: function() {
        return codegen_1.stringify;
      } });
      Object.defineProperty(exports, "nil", { enumerable: true, get: function() {
        return codegen_1.nil;
      } });
      Object.defineProperty(exports, "Name", { enumerable: true, get: function() {
        return codegen_1.Name;
      } });
      Object.defineProperty(exports, "CodeGen", { enumerable: true, get: function() {
        return codegen_1.CodeGen;
      } });
      var validation_error_1 = require_validation_error();
      Object.defineProperty(exports, "ValidationError", { enumerable: true, get: function() {
        return validation_error_1.default;
      } });
      var ref_error_1 = require_ref_error();
      Object.defineProperty(exports, "MissingRefError", { enumerable: true, get: function() {
        return ref_error_1.default;
      } });
    }
  });

  // redprompt/node_modules/.pnpm/ajv-formats@3.0.1_ajv@8.20.0/node_modules/ajv-formats/dist/formats.js
  var require_formats = __commonJS({
    "redprompt/node_modules/.pnpm/ajv-formats@3.0.1_ajv@8.20.0/node_modules/ajv-formats/dist/formats.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.formatNames = exports.fastFormats = exports.fullFormats = void 0;
      function fmtDef(validate, compare) {
        return { validate, compare };
      }
      exports.fullFormats = {
        // date: http://tools.ietf.org/html/rfc3339#section-5.6
        date: fmtDef(date, compareDate),
        // date-time: http://tools.ietf.org/html/rfc3339#section-5.6
        time: fmtDef(getTime(true), compareTime),
        "date-time": fmtDef(getDateTime(true), compareDateTime),
        "iso-time": fmtDef(getTime(), compareIsoTime),
        "iso-date-time": fmtDef(getDateTime(), compareIsoDateTime),
        // duration: https://tools.ietf.org/html/rfc3339#appendix-A
        duration: /^P(?!$)((\d+Y)?(\d+M)?(\d+D)?(T(?=\d)(\d+H)?(\d+M)?(\d+S)?)?|(\d+W)?)$/,
        uri,
        "uri-reference": /^(?:[a-z][a-z0-9+\-.]*:)?(?:\/?\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:]|%[0-9a-f]{2})*@)?(?:\[(?:(?:(?:(?:[0-9a-f]{1,4}:){6}|::(?:[0-9a-f]{1,4}:){5}|(?:[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){4}|(?:(?:[0-9a-f]{1,4}:){0,1}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){3}|(?:(?:[0-9a-f]{1,4}:){0,2}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){2}|(?:(?:[0-9a-f]{1,4}:){0,3}[0-9a-f]{1,4})?::[0-9a-f]{1,4}:|(?:(?:[0-9a-f]{1,4}:){0,4}[0-9a-f]{1,4})?::)(?:[0-9a-f]{1,4}:[0-9a-f]{1,4}|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?))|(?:(?:[0-9a-f]{1,4}:){0,5}[0-9a-f]{1,4})?::[0-9a-f]{1,4}|(?:(?:[0-9a-f]{1,4}:){0,6}[0-9a-f]{1,4})?::)|[Vv][0-9a-f]+\.[a-z0-9\-._~!$&'()*+,;=:]+)\]|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)|(?:[a-z0-9\-._~!$&'"()*+,;=]|%[0-9a-f]{2})*)(?::\d*)?(?:\/(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})*)*|\/(?:(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})*)*)?|(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'"()*+,;=:@]|%[0-9a-f]{2})*)*)?(?:\?(?:[a-z0-9\-._~!$&'"()*+,;=:@/?]|%[0-9a-f]{2})*)?(?:#(?:[a-z0-9\-._~!$&'"()*+,;=:@/?]|%[0-9a-f]{2})*)?$/i,
        // uri-template: https://tools.ietf.org/html/rfc6570
        "uri-template": /^(?:(?:[^\x00-\x20"'<>%\\^`{|}]|%[0-9a-f]{2})|\{[+#./;?&=,!@|]?(?:[a-z0-9_]|%[0-9a-f]{2})+(?::[1-9][0-9]{0,3}|\*)?(?:,(?:[a-z0-9_]|%[0-9a-f]{2})+(?::[1-9][0-9]{0,3}|\*)?)*\})*$/i,
        // For the source: https://gist.github.com/dperini/729294
        // For test cases: https://mathiasbynens.be/demo/url-regex
        url: /^(?:https?|ftp):\/\/(?:\S+(?::\S*)?@)?(?:(?!(?:10|127)(?:\.\d{1,3}){3})(?!(?:169\.254|192\.168)(?:\.\d{1,3}){2})(?!172\.(?:1[6-9]|2\d|3[0-1])(?:\.\d{1,3}){2})(?:[1-9]\d?|1\d\d|2[01]\d|22[0-3])(?:\.(?:1?\d{1,2}|2[0-4]\d|25[0-5])){2}(?:\.(?:[1-9]\d?|1\d\d|2[0-4]\d|25[0-4]))|(?:(?:[a-z0-9\u{00a1}-\u{ffff}]+-)*[a-z0-9\u{00a1}-\u{ffff}]+)(?:\.(?:[a-z0-9\u{00a1}-\u{ffff}]+-)*[a-z0-9\u{00a1}-\u{ffff}]+)*(?:\.(?:[a-z\u{00a1}-\u{ffff}]{2,})))(?::\d{2,5})?(?:\/[^\s]*)?$/iu,
        email: /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i,
        hostname: /^(?=.{1,253}\.?$)[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[-0-9a-z]{0,61}[0-9a-z])?)*\.?$/i,
        // optimized https://www.safaribooksonline.com/library/view/regular-expressions-cookbook/9780596802837/ch07s16.html
        ipv4: /^(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)$/,
        ipv6: /^((([0-9a-f]{1,4}:){7}([0-9a-f]{1,4}|:))|(([0-9a-f]{1,4}:){6}(:[0-9a-f]{1,4}|((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3})|:))|(([0-9a-f]{1,4}:){5}(((:[0-9a-f]{1,4}){1,2})|:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3})|:))|(([0-9a-f]{1,4}:){4}(((:[0-9a-f]{1,4}){1,3})|((:[0-9a-f]{1,4})?:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9a-f]{1,4}:){3}(((:[0-9a-f]{1,4}){1,4})|((:[0-9a-f]{1,4}){0,2}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9a-f]{1,4}:){2}(((:[0-9a-f]{1,4}){1,5})|((:[0-9a-f]{1,4}){0,3}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(([0-9a-f]{1,4}:){1}(((:[0-9a-f]{1,4}){1,6})|((:[0-9a-f]{1,4}){0,4}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:))|(:(((:[0-9a-f]{1,4}){1,7})|((:[0-9a-f]{1,4}){0,5}:((25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}))|:)))$/i,
        regex,
        // uuid: http://tools.ietf.org/html/rfc4122
        uuid: /^(?:urn:uuid:)?[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i,
        // JSON-pointer: https://tools.ietf.org/html/rfc6901
        // uri fragment: https://tools.ietf.org/html/rfc3986#appendix-A
        "json-pointer": /^(?:\/(?:[^~/]|~0|~1)*)*$/,
        "json-pointer-uri-fragment": /^#(?:\/(?:[a-z0-9_\-.!$&'()*+,;:=@]|%[0-9a-f]{2}|~0|~1)*)*$/i,
        // relative JSON-pointer: http://tools.ietf.org/html/draft-luff-relative-json-pointer-00
        "relative-json-pointer": /^(?:0|[1-9][0-9]*)(?:#|(?:\/(?:[^~/]|~0|~1)*)*)$/,
        // the following formats are used by the openapi specification: https://spec.openapis.org/oas/v3.0.0#data-types
        // byte: https://github.com/miguelmota/is-base64
        byte,
        // signed 32 bit integer
        int32: { type: "number", validate: validateInt32 },
        // signed 64 bit integer
        int64: { type: "number", validate: validateInt64 },
        // C-type float
        float: { type: "number", validate: validateNumber },
        // C-type double
        double: { type: "number", validate: validateNumber },
        // hint to the UI to hide input strings
        password: true,
        // unchecked string payload
        binary: true
      };
      exports.fastFormats = {
        ...exports.fullFormats,
        date: fmtDef(/^\d\d\d\d-[0-1]\d-[0-3]\d$/, compareDate),
        time: fmtDef(/^(?:[0-2]\d:[0-5]\d:[0-5]\d|23:59:60)(?:\.\d+)?(?:z|[+-]\d\d(?::?\d\d)?)$/i, compareTime),
        "date-time": fmtDef(/^\d\d\d\d-[0-1]\d-[0-3]\dt(?:[0-2]\d:[0-5]\d:[0-5]\d|23:59:60)(?:\.\d+)?(?:z|[+-]\d\d(?::?\d\d)?)$/i, compareDateTime),
        "iso-time": fmtDef(/^(?:[0-2]\d:[0-5]\d:[0-5]\d|23:59:60)(?:\.\d+)?(?:z|[+-]\d\d(?::?\d\d)?)?$/i, compareIsoTime),
        "iso-date-time": fmtDef(/^\d\d\d\d-[0-1]\d-[0-3]\d[t\s](?:[0-2]\d:[0-5]\d:[0-5]\d|23:59:60)(?:\.\d+)?(?:z|[+-]\d\d(?::?\d\d)?)?$/i, compareIsoDateTime),
        // uri: https://github.com/mafintosh/is-my-json-valid/blob/master/formats.js
        uri: /^(?:[a-z][a-z0-9+\-.]*:)(?:\/?\/)?[^\s]*$/i,
        "uri-reference": /^(?:(?:[a-z][a-z0-9+\-.]*:)?\/?\/)?(?:[^\\\s#][^\s#]*)?(?:#[^\\\s]*)?$/i,
        // email (sources from jsen validator):
        // http://stackoverflow.com/questions/201323/using-a-regular-expression-to-validate-an-email-address#answer-8829363
        // http://www.w3.org/TR/html5/forms.html#valid-e-mail-address (search for 'wilful violation')
        email: /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/i
      };
      exports.formatNames = Object.keys(exports.fullFormats);
      function isLeapYear(year) {
        return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
      }
      var DATE = /^(\d\d\d\d)-(\d\d)-(\d\d)$/;
      var DAYS = [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
      function date(str) {
        const matches = DATE.exec(str);
        if (!matches)
          return false;
        const year = +matches[1];
        const month = +matches[2];
        const day = +matches[3];
        return month >= 1 && month <= 12 && day >= 1 && day <= (month === 2 && isLeapYear(year) ? 29 : DAYS[month]);
      }
      function compareDate(d1, d2) {
        if (!(d1 && d2))
          return void 0;
        if (d1 > d2)
          return 1;
        if (d1 < d2)
          return -1;
        return 0;
      }
      var TIME = /^(\d\d):(\d\d):(\d\d(?:\.\d+)?)(z|([+-])(\d\d)(?::?(\d\d))?)?$/i;
      function getTime(strictTimeZone) {
        return function time(str) {
          const matches = TIME.exec(str);
          if (!matches)
            return false;
          const hr = +matches[1];
          const min = +matches[2];
          const sec = +matches[3];
          const tz = matches[4];
          const tzSign = matches[5] === "-" ? -1 : 1;
          const tzH = +(matches[6] || 0);
          const tzM = +(matches[7] || 0);
          if (tzH > 23 || tzM > 59 || strictTimeZone && !tz)
            return false;
          if (hr <= 23 && min <= 59 && sec < 60)
            return true;
          const utcMin = min - tzM * tzSign;
          const utcHr = hr - tzH * tzSign - (utcMin < 0 ? 1 : 0);
          return (utcHr === 23 || utcHr === -1) && (utcMin === 59 || utcMin === -1) && sec < 61;
        };
      }
      function compareTime(s1, s2) {
        if (!(s1 && s2))
          return void 0;
        const t1 = (/* @__PURE__ */ new Date("2020-01-01T" + s1)).valueOf();
        const t2 = (/* @__PURE__ */ new Date("2020-01-01T" + s2)).valueOf();
        if (!(t1 && t2))
          return void 0;
        return t1 - t2;
      }
      function compareIsoTime(t1, t2) {
        if (!(t1 && t2))
          return void 0;
        const a1 = TIME.exec(t1);
        const a2 = TIME.exec(t2);
        if (!(a1 && a2))
          return void 0;
        t1 = a1[1] + a1[2] + a1[3];
        t2 = a2[1] + a2[2] + a2[3];
        if (t1 > t2)
          return 1;
        if (t1 < t2)
          return -1;
        return 0;
      }
      var DATE_TIME_SEPARATOR = /t|\s/i;
      function getDateTime(strictTimeZone) {
        const time = getTime(strictTimeZone);
        return function date_time(str) {
          const dateTime = str.split(DATE_TIME_SEPARATOR);
          return dateTime.length === 2 && date(dateTime[0]) && time(dateTime[1]);
        };
      }
      function compareDateTime(dt1, dt2) {
        if (!(dt1 && dt2))
          return void 0;
        const d1 = new Date(dt1).valueOf();
        const d2 = new Date(dt2).valueOf();
        if (!(d1 && d2))
          return void 0;
        return d1 - d2;
      }
      function compareIsoDateTime(dt1, dt2) {
        if (!(dt1 && dt2))
          return void 0;
        const [d1, t1] = dt1.split(DATE_TIME_SEPARATOR);
        const [d2, t2] = dt2.split(DATE_TIME_SEPARATOR);
        const res = compareDate(d1, d2);
        if (res === void 0)
          return void 0;
        return res || compareTime(t1, t2);
      }
      var NOT_URI_FRAGMENT = /\/|:/;
      var URI = /^(?:[a-z][a-z0-9+\-.]*:)(?:\/?\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:]|%[0-9a-f]{2})*@)?(?:\[(?:(?:(?:(?:[0-9a-f]{1,4}:){6}|::(?:[0-9a-f]{1,4}:){5}|(?:[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){4}|(?:(?:[0-9a-f]{1,4}:){0,1}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){3}|(?:(?:[0-9a-f]{1,4}:){0,2}[0-9a-f]{1,4})?::(?:[0-9a-f]{1,4}:){2}|(?:(?:[0-9a-f]{1,4}:){0,3}[0-9a-f]{1,4})?::[0-9a-f]{1,4}:|(?:(?:[0-9a-f]{1,4}:){0,4}[0-9a-f]{1,4})?::)(?:[0-9a-f]{1,4}:[0-9a-f]{1,4}|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?))|(?:(?:[0-9a-f]{1,4}:){0,5}[0-9a-f]{1,4})?::[0-9a-f]{1,4}|(?:(?:[0-9a-f]{1,4}:){0,6}[0-9a-f]{1,4})?::)|[Vv][0-9a-f]+\.[a-z0-9\-._~!$&'()*+,;=:]+)\]|(?:(?:25[0-5]|2[0-4]\d|[01]?\d\d?)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d\d?)|(?:[a-z0-9\-._~!$&'()*+,;=]|%[0-9a-f]{2})*)(?::\d*)?(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*|\/(?:(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*)?|(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})+(?:\/(?:[a-z0-9\-._~!$&'()*+,;=:@]|%[0-9a-f]{2})*)*)(?:\?(?:[a-z0-9\-._~!$&'()*+,;=:@/?]|%[0-9a-f]{2})*)?(?:#(?:[a-z0-9\-._~!$&'()*+,;=:@/?]|%[0-9a-f]{2})*)?$/i;
      function uri(str) {
        return NOT_URI_FRAGMENT.test(str) && URI.test(str);
      }
      var BYTE = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/gm;
      function byte(str) {
        BYTE.lastIndex = 0;
        return BYTE.test(str);
      }
      var MIN_INT32 = -(2 ** 31);
      var MAX_INT32 = 2 ** 31 - 1;
      function validateInt32(value) {
        return Number.isInteger(value) && value <= MAX_INT32 && value >= MIN_INT32;
      }
      function validateInt64(value) {
        return Number.isInteger(value);
      }
      function validateNumber() {
        return true;
      }
      var Z_ANCHOR = /[^\\]\\Z/;
      function regex(str) {
        if (Z_ANCHOR.test(str))
          return false;
        try {
          new RegExp(str);
          return true;
        } catch (e) {
          return false;
        }
      }
    }
  });

  // redprompt/node_modules/.pnpm/ajv-formats@3.0.1_ajv@8.20.0/node_modules/ajv-formats/dist/limit.js
  var require_limit = __commonJS({
    "redprompt/node_modules/.pnpm/ajv-formats@3.0.1_ajv@8.20.0/node_modules/ajv-formats/dist/limit.js"(exports) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.formatLimitDefinition = void 0;
      var ajv_1 = require_ajv();
      var codegen_1 = require_codegen();
      var ops = codegen_1.operators;
      var KWDs = {
        formatMaximum: { okStr: "<=", ok: ops.LTE, fail: ops.GT },
        formatMinimum: { okStr: ">=", ok: ops.GTE, fail: ops.LT },
        formatExclusiveMaximum: { okStr: "<", ok: ops.LT, fail: ops.GTE },
        formatExclusiveMinimum: { okStr: ">", ok: ops.GT, fail: ops.LTE }
      };
      var error = {
        message: ({ keyword, schemaCode }) => (0, codegen_1.str)`should be ${KWDs[keyword].okStr} ${schemaCode}`,
        params: ({ keyword, schemaCode }) => (0, codegen_1._)`{comparison: ${KWDs[keyword].okStr}, limit: ${schemaCode}}`
      };
      exports.formatLimitDefinition = {
        keyword: Object.keys(KWDs),
        type: "string",
        schemaType: "string",
        $data: true,
        error,
        code(cxt) {
          const { gen, data, schemaCode, keyword, it } = cxt;
          const { opts, self } = it;
          if (!opts.validateFormats)
            return;
          const fCxt = new ajv_1.KeywordCxt(it, self.RULES.all.format.definition, "format");
          if (fCxt.$data)
            validate$DataFormat();
          else
            validateFormat();
          function validate$DataFormat() {
            const fmts = gen.scopeValue("formats", {
              ref: self.formats,
              code: opts.code.formats
            });
            const fmt = gen.const("fmt", (0, codegen_1._)`${fmts}[${fCxt.schemaCode}]`);
            cxt.fail$data((0, codegen_1.or)((0, codegen_1._)`typeof ${fmt} != "object"`, (0, codegen_1._)`${fmt} instanceof RegExp`, (0, codegen_1._)`typeof ${fmt}.compare != "function"`, compareCode(fmt)));
          }
          function validateFormat() {
            const format = fCxt.schema;
            const fmtDef = self.formats[format];
            if (!fmtDef || fmtDef === true)
              return;
            if (typeof fmtDef != "object" || fmtDef instanceof RegExp || typeof fmtDef.compare != "function") {
              throw new Error(`"${keyword}": format "${format}" does not define "compare" function`);
            }
            const fmt = gen.scopeValue("formats", {
              key: format,
              ref: fmtDef,
              code: opts.code.formats ? (0, codegen_1._)`${opts.code.formats}${(0, codegen_1.getProperty)(format)}` : void 0
            });
            cxt.fail$data(compareCode(fmt));
          }
          function compareCode(fmt) {
            return (0, codegen_1._)`${fmt}.compare(${data}, ${schemaCode}) ${KWDs[keyword].fail} 0`;
          }
        },
        dependencies: ["format"]
      };
      var formatLimitPlugin = (ajv) => {
        ajv.addKeyword(exports.formatLimitDefinition);
        return ajv;
      };
      exports.default = formatLimitPlugin;
    }
  });

  // redprompt/node_modules/.pnpm/ajv-formats@3.0.1_ajv@8.20.0/node_modules/ajv-formats/dist/index.js
  var require_dist = __commonJS({
    "redprompt/node_modules/.pnpm/ajv-formats@3.0.1_ajv@8.20.0/node_modules/ajv-formats/dist/index.js"(exports, module) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      var formats_1 = require_formats();
      var limit_1 = require_limit();
      var codegen_1 = require_codegen();
      var fullName = new codegen_1.Name("fullFormats");
      var fastName = new codegen_1.Name("fastFormats");
      var formatsPlugin = (ajv, opts = { keywords: true }) => {
        if (Array.isArray(opts)) {
          addFormats2(ajv, opts, formats_1.fullFormats, fullName);
          return ajv;
        }
        const [formats, exportName] = opts.mode === "fast" ? [formats_1.fastFormats, fastName] : [formats_1.fullFormats, fullName];
        const list = opts.formats || formats_1.formatNames;
        addFormats2(ajv, list, formats, exportName);
        if (opts.keywords)
          (0, limit_1.default)(ajv);
        return ajv;
      };
      formatsPlugin.get = (name, mode = "full") => {
        const formats = mode === "fast" ? formats_1.fastFormats : formats_1.fullFormats;
        const f = formats[name];
        if (!f)
          throw new Error(`Unknown format "${name}"`);
        return f;
      };
      function addFormats2(ajv, list, fs, exportName) {
        var _a;
        var _b;
        (_a = (_b = ajv.opts.code).formats) !== null && _a !== void 0 ? _a : _b.formats = (0, codegen_1._)`require("ajv-formats/dist/formats").${exportName}`;
        for (const f of list)
          ajv.addFormat(f, fs[f]);
      }
      module.exports = exports = formatsPlugin;
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.default = formatsPlugin;
    }
  });

  // redprompt/packages/bridge/dist/address-parser.js
  function parseHex(hex) {
    return Number.parseInt(hex, 16);
  }
  function parseAddressBook(raw) {
    return {
      engine: raw.engine,
      moneyAddr: parseHex(raw.addresses.money.address),
      pedPtrAddr: parseHex(raw.addresses.pedPtr.address),
      healthOffset: parseHex(raw.addresses.health.offset),
      posOffsets: {
        x: parseHex(raw.addresses.position.offsets.x),
        y: parseHex(raw.addresses.position.offsets.y),
        z: parseHex(raw.addresses.position.offsets.z)
      },
      cheatString: raw.addresses.cheatString ? { addr: parseHex(raw.addresses.cheatString.address), length: raw.addresses.cheatString.length } : void 0,
      frontend: raw.addresses.frontend ? {
        gameState: parseHex(raw.addresses.frontend.gameState),
        shutDownRequested: parseHex(raw.addresses.frontend.shutDownRequested),
        gameNotLoaded: parseHex(raw.addresses.frontend.gameNotLoaded),
        stateFrontend: raw.addresses.frontend.stateFrontend,
        statePlaying: raw.addresses.frontend.statePlaying
      } : void 0,
      cheats: raw.cheats
    };
  }

  // redprompt/packages/bridge/dist/memory.js
  var WasmMemoryAdapter = class {
    constructor(getModule) {
      __publicField(this, "getModule");
      this.getModule = getModule;
    }
    isReady() {
      const mod = this.getModule();
      return Boolean(mod?.HEAP32 && mod?.HEAPF32);
    }
    readI32(byteOffset) {
      const heap = this.getModule()?.HEAP32;
      if (!heap)
        throw new Error("WASM HEAP32 not ready");
      return heap[byteOffset >> 2];
    }
    writeI32(byteOffset, value) {
      const heap = this.getModule()?.HEAP32;
      if (!heap)
        throw new Error("WASM HEAP32 not ready");
      heap[byteOffset >> 2] = value | 0;
    }
    readF32(byteOffset) {
      const heap = this.getModule()?.HEAPF32;
      if (!heap)
        throw new Error("WASM HEAPF32 not ready");
      return heap[byteOffset >> 2];
    }
    writeF32(byteOffset, value) {
      const heap = this.getModule()?.HEAPF32;
      if (!heap)
        throw new Error("WASM HEAPF32 not ready");
      heap[byteOffset >> 2] = value;
    }
  };

  // redprompt/packages/bridge/dist/handlers.js
  var HANDLERS = {
    set_money(effect, ctx) {
      if (ctx.memory.isReady()) {
        ctx.memory.writeI32(ctx.addresses.moneyAddr, effect.amount);
      }
      ctx.hooks.onMoneyUpdated?.(effect.amount);
    },
    add_money(effect, ctx) {
      const next = ctx.getOfficialMoney() + effect.amount;
      if (ctx.memory.isReady()) {
        ctx.memory.writeI32(ctx.addresses.moneyAddr, next);
      }
      ctx.hooks.onMoneyUpdated?.(next);
    },
    async set_wanted(effect, ctx) {
      await ctx.cheats.typeCheat(ctx.addresses.cheats.clearWanted);
      const raises = Math.ceil(effect.level / 2);
      for (let i = 0; i < raises; i++) {
        await ctx.cheats.typeCheat(ctx.addresses.cheats.raiseWanted);
      }
    },
    async clear_wanted(_effect, ctx) {
      await ctx.cheats.typeCheat(ctx.addresses.cheats.clearWanted);
    },
    async give_weapon(effect, ctx) {
      const code = ctx.addresses.cheats.weapons[effect.weapon] ?? ctx.addresses.cheats.weapons.tier2;
      if (code)
        await ctx.cheats.typeCheat(code);
    },
    async spawn_vehicle(effect, ctx) {
      const code = ctx.addresses.cheats.vehicles[effect.model];
      if (code)
        await ctx.cheats.typeCheat(code);
      else
        ctx.hooks.onNotify?.(`Vehicle "${effect.model}" has no spawn code in this engine`, "warning");
    },
    set_health(effect, ctx) {
      if (!ctx.memory.isReady())
        return;
      const pedPtr = ctx.memory.readI32(ctx.addresses.pedPtrAddr);
      if (pedPtr > 0) {
        ctx.memory.writeF32(pedPtr + ctx.addresses.healthOffset, effect.value);
      }
    },
    teleport(effect, ctx) {
      if (!ctx.memory.isReady())
        return;
      const pedPtr = ctx.memory.readI32(ctx.addresses.pedPtrAddr);
      if (pedPtr > 0) {
        ctx.memory.writeF32(pedPtr + ctx.addresses.posOffsets.x, effect.x);
        ctx.memory.writeF32(pedPtr + ctx.addresses.posOffsets.y, effect.y);
        ctx.memory.writeF32(pedPtr + ctx.addresses.posOffsets.z, effect.z);
      }
    },
    notify(effect, ctx) {
      ctx.hooks.onNotify?.(effect.message, effect.level ?? "info");
    },
    unlock_zone(effect, ctx) {
      ctx.hooks.onUnlockZone?.(effect.zone);
    },
    async load_world_template(effect, ctx) {
      await ctx.hooks.onLoadWorldTemplate?.(effect.template);
    }
  };
  async function applyEffect(effect, ctx) {
    const handler = HANDLERS[effect.type];
    await handler(effect, ctx);
  }

  // node-shim:fs
  var SCHEMAS = { "effects.schema.json": '{\n  "$schema": "http://json-schema.org/draft-07/schema#",\n  "$id": "https://redprompt.local/schemas/v1/effects.schema.json",\n  "title": "RedPrompt Effect Contract v1",\n  "description": "Effects emitted by Core and executed by Game Bridge in game RAM / Overlay.",\n  "type": "object",\n  "oneOf": [\n    {\n      "type": "object",\n      "additionalProperties": false,\n      "required": ["type", "amount"],\n      "properties": {\n        "type": { "const": "set_money" },\n        "amount": { "type": "number", "minimum": 0 }\n      }\n    },\n    {\n      "type": "object",\n      "additionalProperties": false,\n      "required": ["type", "amount"],\n      "properties": {\n        "type": { "const": "add_money" },\n        "amount": { "type": "number" }\n      }\n    },\n    {\n      "type": "object",\n      "additionalProperties": false,\n      "required": ["type", "level"],\n      "properties": {\n        "type": { "const": "set_wanted" },\n        "level": { "type": "integer", "minimum": 0, "maximum": 6 }\n      }\n    },\n    {\n      "type": "object",\n      "additionalProperties": false,\n      "required": ["type"],\n      "properties": {\n        "type": { "const": "clear_wanted" }\n      }\n    },\n    {\n      "type": "object",\n      "additionalProperties": false,\n      "required": ["type", "weapon"],\n      "properties": {\n        "type": { "const": "give_weapon" },\n        "weapon": { "type": "string", "minLength": 1 },\n        "ammo": { "type": "integer", "minimum": 0 }\n      }\n    },\n    {\n      "type": "object",\n      "additionalProperties": false,\n      "required": ["type", "model"],\n      "properties": {\n        "type": { "const": "spawn_vehicle" },\n        "model": { "type": "string", "minLength": 1 },\n        "near_player": { "type": "boolean" }\n      }\n    },\n    {\n      "type": "object",\n      "additionalProperties": false,\n      "required": ["type", "value"],\n      "properties": {\n        "type": { "const": "set_health" },\n        "value": { "type": "number", "minimum": 0, "maximum": 200 }\n      }\n    },\n    {\n      "type": "object",\n      "additionalProperties": false,\n      "required": ["type", "x", "y", "z"],\n      "properties": {\n        "type": { "const": "teleport" },\n        "x": { "type": "number" },\n        "y": { "type": "number" },\n        "z": { "type": "number" }\n      }\n    },\n    {\n      "type": "object",\n      "additionalProperties": false,\n      "required": ["type", "message"],\n      "properties": {\n        "type": { "const": "notify" },\n        "message": { "type": "string", "minLength": 1 },\n        "level": { "type": "string", "enum": ["info", "success", "warning", "error"] },\n        "duration_ms": { "type": "integer", "minimum": 500 }\n      }\n    },\n    {\n      "type": "object",\n      "additionalProperties": false,\n      "required": ["type", "zone"],\n      "properties": {\n        "type": { "const": "unlock_zone" },\n        "zone": { "type": "string", "minLength": 1 }\n      }\n    },\n    {\n      "type": "object",\n      "additionalProperties": false,\n      "required": ["type", "template"],\n      "properties": {\n        "type": { "const": "load_world_template" },\n        "template": { "type": "string", "minLength": 1 }\n      }\n    }\n  ]\n}\n', "lab.schema.json": '{\n  "$schema": "http://json-schema.org/draft-07/schema#",\n  "$id": "https://redprompt.local/schemas/v1/lab.schema.json",\n  "title": "RedPrompt Lab Manifest Contract v1",\n  "description": "Manifest schema for labs/<id>/lab.yaml plugins.",\n  "type": "object",\n  "additionalProperties": false,\n  "required": ["id", "title", "zone", "difficulty", "runtime", "keys"],\n  "properties": {\n    "contract_version": {\n      "type": "string",\n      "const": "v1",\n      "default": "v1"\n    },\n    "id": {\n      "type": "string",\n      "pattern": "^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$"\n    },\n    "title": {\n      "type": "string",\n      "minLength": 2,\n      "maxLength": 120\n    },\n    "zone": {\n      "type": "string",\n      "pattern": "^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$"\n    },\n    "tier": {\n      "oneOf": [\n        { "type": "integer", "minimum": 1, "maximum": 4 },\n        { "const": "ghost" }\n      ]\n    },\n    "difficulty": {\n      "type": "string",\n      "enum": ["simple", "medium", "high", "critical", "ghost"]\n    },\n    "category": {\n      "type": "string",\n      "minLength": 2\n    },\n    "isolated": {\n      "type": "boolean",\n      "default": false\n    },\n    "requires_presence": {\n      "type": "boolean",\n      "default": false\n    },\n    "unlock": {\n      "type": "object",\n      "additionalProperties": false,\n      "properties": {\n        "after": {\n          "type": "array",\n          "items": { "type": "string", "pattern": "^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$" }\n        },\n        "keys_required": {\n          "type": "integer",\n          "minimum": 0\n        },\n        "tier": {\n          "type": "integer",\n          "minimum": 1,\n          "maximum": 4\n        }\n      }\n    },\n    "runtime": {\n      "type": "object",\n      "additionalProperties": false,\n      "required": ["scope", "services", "limits"],\n      "properties": {\n        "scope": {\n          "type": "string",\n          "enum": ["per-player", "shared"]\n        },\n        "services": {\n          "type": "object",\n          "minProperties": 1,\n          "additionalProperties": {\n            "type": "object",\n            "additionalProperties": false,\n            "required": ["port"],\n            "anyOf": [\n              { "required": ["build"] },\n              { "required": ["image"] }\n            ],\n            "properties": {\n              "build": { "type": "string", "minLength": 1 },\n              "image": { "type": "string", "minLength": 1 },\n              "port": { "type": "integer", "minimum": 1, "maximum": 65535 },\n              "public": { "type": "boolean", "default": false },\n              "host": { "type": "string", "pattern": "^[a-z0-9][a-z0-9-]{0,30}[a-z0-9]$" },\n              "env": {\n                "type": "object",\n                "additionalProperties": { "type": "string" }\n              },\n              "sandbox": {\n                "type": "string",\n                "enum": ["default", "gvisor"],\n                "default": "default"\n              },\n              "healthcheck": { "type": "string", "minLength": 1 }\n            }\n          }\n        },\n        "needs": {\n          "type": "array",\n          "items": { "type": "string", "minLength": 1 },\n          "uniqueItems": true\n        },\n        "limits": {\n          "type": "object",\n          "additionalProperties": false,\n          "required": ["cpu", "memory"],\n          "properties": {\n            "cpu": {\n              "oneOf": [\n                { "type": "number", "exclusiveMinimum": 0, "maximum": 8 },\n                { "type": "string", "pattern": "^[0-9]+(\\\\.[0-9]+)?$" }\n              ]\n            },\n            "memory": {\n              "type": "string",\n              "pattern": "^[0-9]+(m|g|M|G)$"\n            },\n            "egress": {\n              "type": "string",\n              "enum": ["none", "internal"],\n              "default": "none"\n            }\n          }\n        },\n        "idle_timeout_seconds": {\n          "type": "integer",\n          "minimum": 30\n        }\n      }\n    },\n    "keys": {\n      "type": "array",\n      "minItems": 1,\n      "items": {\n        "type": "object",\n        "additionalProperties": false,\n        "required": ["id", "kind"],\n        "properties": {\n          "id": { "type": "string", "pattern": "^[a-zA-Z0-9_-]{1,32}$" },\n          "kind": { "type": "string", "enum": ["flag", "event"] },\n          "points_tier": {\n            "type": "string",\n            "enum": ["simple", "medium", "high", "critical", "ghost"]\n          },\n          "points": { "type": "integer", "minimum": 0 },\n          "event": { "type": "string", "minLength": 2 },\n          "title": { "type": "string", "minLength": 1 },\n          "description": { "type": "string" }\n        },\n        "if": {\n          "properties": { "kind": { "const": "event" } }\n        },\n        "then": {\n          "required": ["event"]\n        }\n      }\n    },\n    "effects": {\n      "type": "object",\n      "additionalProperties": false,\n      "properties": {\n        "on_complete": {\n          "type": "array",\n          "items": { "$ref": "effects.schema.json" }\n        },\n        "on_key": {\n          "type": "object",\n          "additionalProperties": {\n            "type": "array",\n            "items": { "$ref": "effects.schema.json" }\n          }\n        }\n      }\n    },\n    "hints": {\n      "oneOf": [\n        { "type": "string", "minLength": 1 },\n        {\n          "type": "array",\n          "items": {\n            "type": "object",\n            "additionalProperties": false,\n            "required": ["text"],\n            "properties": {\n              "cost": { "type": "integer", "minimum": 0 },\n              "text": { "type": "string", "minLength": 1 }\n            }\n          }\n        }\n      ]\n    },\n    "brief": { "type": "string", "minLength": 1 },\n    "bots": {\n      "type": "array",\n      "items": {\n        "type": "object",\n        "additionalProperties": false,\n        "required": ["name", "script"],\n        "properties": {\n          "name": { "type": "string", "minLength": 1 },\n          "script": { "type": "string", "minLength": 1 },\n          "interval_seconds": { "type": "integer", "minimum": 5 }\n        }\n      }\n    }\n  }\n}\n', "events.schema.json": '{\n  "$schema": "http://json-schema.org/draft-07/schema#",\n  "$id": "https://redprompt.local/schemas/v1/events.schema.json",\n  "title": "RedPrompt Events Contract v1",\n  "description": "Schemas for Lab->Core signed events, Bridge->Core telemetry/acks, and Core->Client WebSocket messages.",\n  "definitions": {\n    "LabEvent": {\n      "type": "object",\n      "additionalProperties": false,\n      "required": ["instance_id", "lab_id", "event", "timestamp", "nonce"],\n      "properties": {\n        "instance_id": { "type": "string", "minLength": 1 },\n        "lab_id": { "type": "string", "pattern": "^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$" },\n        "event": { "type": "string", "pattern": "^[a-z0-9_]+(\\\\.[a-z0-9_]+)+$" },\n        "timestamp": { "type": "integer", "minimum": 0 },\n        "nonce": { "type": "string", "minLength": 8 },\n        "evidence": { "type": "object" },\n        "signature": { "type": "string", "pattern": "^[a-f0-9]{64}$" }\n      }\n    },\n    "BridgeTelemetryPosition": {\n      "type": "object",\n      "additionalProperties": false,\n      "required": ["type", "x", "y", "z", "timestamp"],\n      "properties": {\n        "type": { "const": "telemetry.position" },\n        "x": { "type": "number" },\n        "y": { "type": "number" },\n        "z": { "type": "number" },\n        "timestamp": { "type": "integer", "minimum": 0 }\n      }\n    },\n    "BridgeEffectAck": {\n      "type": "object",\n      "additionalProperties": false,\n      "required": ["type", "effect_id", "status", "timestamp"],\n      "properties": {\n        "type": { "const": "effect.ack" },\n        "effect_id": { "type": "string", "minLength": 1 },\n        "status": { "type": "string", "enum": ["applied", "failed"] },\n        "error": { "type": "string" },\n        "timestamp": { "type": "integer", "minimum": 0 }\n      }\n    },\n    "BridgeInboundMessage": {\n      "oneOf": [\n        { "$ref": "#/definitions/BridgeTelemetryPosition" },\n        { "$ref": "#/definitions/BridgeEffectAck" }\n      ]\n    },\n    "CoreStateMessage": {\n      "type": "object",\n      "additionalProperties": false,\n      "required": ["type", "payload"],\n      "properties": {\n        "type": { "const": "state" },\n        "payload": {\n          "type": "object",\n          "required": ["user_id", "xp", "money", "wanted", "unlocked_zones"],\n          "properties": {\n            "user_id": { "type": "string", "minLength": 1 },\n            "username": { "type": "string" },\n            "xp": { "type": "integer", "minimum": 0 },\n            "rank": { "type": "string" },\n            "money": { "type": "number", "minimum": 0 },\n            "wanted": { "type": "integer", "minimum": 0, "maximum": 6 },\n            "unlocked_zones": {\n              "type": "array",\n              "items": { "type": "string" }\n            },\n            "active_lab": { "type": ["string", "null"] }\n          }\n        }\n      }\n    },\n    "CoreEffectMessage": {\n      "type": "object",\n      "additionalProperties": false,\n      "required": ["type", "effect_id", "payload"],\n      "properties": {\n        "type": { "const": "effect" },\n        "effect_id": { "type": "string", "minLength": 1 },\n        "payload": { "$ref": "effects.schema.json" }\n      }\n    },\n    "CoreNotifyMessage": {\n      "type": "object",\n      "additionalProperties": false,\n      "required": ["type", "message"],\n      "properties": {\n        "type": { "const": "notify" },\n        "message": { "type": "string", "minLength": 1 },\n        "level": { "type": "string", "enum": ["info", "success", "warning", "error"] }\n      }\n    },\n    "CoreOutboundMessage": {\n      "oneOf": [\n        { "$ref": "#/definitions/CoreStateMessage" },\n        { "$ref": "#/definitions/CoreEffectMessage" },\n        { "$ref": "#/definitions/CoreNotifyMessage" }\n      ]\n    }\n  }\n}\n', "zones.schema.json": '{\n  "$schema": "http://json-schema.org/draft-07/schema#",\n  "$id": "https://redprompt.local/schemas/v1/zones.schema.json",\n  "title": "RedPrompt World Zones Contract v1",\n  "description": "Schema for world/zones.yaml defining Vice City zones and proximity triggers.",\n  "type": "object",\n  "additionalProperties": false,\n  "required": ["zones"],\n  "properties": {\n    "zones": {\n      "type": "array",\n      "minItems": 1,\n      "items": {\n        "type": "object",\n        "additionalProperties": false,\n        "required": ["id", "name", "island", "center", "radius"],\n        "properties": {\n          "id": { "type": "string", "pattern": "^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$" },\n          "name": { "type": "string", "minLength": 2 },\n          "island": { "type": "string", "enum": ["beach", "starfish", "mainland", "secret"] },\n          "center": {\n            "type": "object",\n            "additionalProperties": false,\n            "required": ["x", "y", "z"],\n            "properties": {\n              "x": { "type": "number" },\n              "y": { "type": "number" },\n              "z": { "type": "number" }\n            }\n          },\n          "radius": { "type": "number", "exclusiveMinimum": 0 },\n          "grace_seconds": { "type": "integer", "minimum": 0, "default": 15 }\n        }\n      }\n    }\n  }\n}\n' };
  function readFileSync(p) {
    const b = String(p).split(/[\\/]/).pop();
    if (SCHEMAS[b] !== void 0) return SCHEMAS[b];
    throw new Error("browser fs shim: unknown file " + p);
  }
  var fs_default = { readFileSync };

  // node-shim:path
  var join = (...a) => a.join("/");
  var resolve = (...a) => a.join("/");
  var dirname = (p) => String(p).replace(/[\\/][^\\/]*$/, "");
  var path_default = { join, resolve, dirname };

  // node-shim:url
  var fileURLToPath = (u) => String(u);

  // redprompt/packages/contracts/dist/validator.js
  var import_ajv = __toESM(require_ajv(), 1);
  var import_ajv_formats = __toESM(require_dist(), 1);

  // redprompt/node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/browser/dist/nodes/identity.js
  var ALIAS = Symbol.for("yaml.alias");
  var DOC = Symbol.for("yaml.document");
  var MAP = Symbol.for("yaml.map");
  var PAIR = Symbol.for("yaml.pair");
  var SCALAR = Symbol.for("yaml.scalar");
  var SEQ = Symbol.for("yaml.seq");
  var NODE_TYPE = Symbol.for("yaml.node.type");
  var isAlias = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === ALIAS;
  var isDocument = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === DOC;
  var isMap = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === MAP;
  var isPair = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === PAIR;
  var isScalar = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === SCALAR;
  var isSeq = (node) => !!node && typeof node === "object" && node[NODE_TYPE] === SEQ;
  function isCollection(node) {
    if (node && typeof node === "object")
      switch (node[NODE_TYPE]) {
        case MAP:
        case SEQ:
          return true;
      }
    return false;
  }
  function isNode(node) {
    if (node && typeof node === "object")
      switch (node[NODE_TYPE]) {
        case ALIAS:
        case MAP:
        case SCALAR:
        case SEQ:
          return true;
      }
    return false;
  }
  var hasAnchor = (node) => (isScalar(node) || isCollection(node)) && !!node.anchor;

  // redprompt/node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/browser/dist/visit.js
  var BREAK = Symbol("break visit");
  var SKIP = Symbol("skip children");
  var REMOVE = Symbol("remove node");
  function visit(node, visitor) {
    const visitor_ = initVisitor(visitor);
    if (isDocument(node)) {
      const cd = visit_(null, node.contents, visitor_, Object.freeze([node]));
      if (cd === REMOVE)
        node.contents = null;
    } else
      visit_(null, node, visitor_, Object.freeze([]));
  }
  visit.BREAK = BREAK;
  visit.SKIP = SKIP;
  visit.REMOVE = REMOVE;
  function visit_(key, node, visitor, path) {
    const ctrl = callVisitor(key, node, visitor, path);
    if (isNode(ctrl) || isPair(ctrl)) {
      replaceNode(key, path, ctrl);
      return visit_(key, ctrl, visitor, path);
    }
    if (typeof ctrl !== "symbol") {
      if (isCollection(node)) {
        path = Object.freeze(path.concat(node));
        for (let i = 0; i < node.items.length; ++i) {
          const ci = visit_(i, node.items[i], visitor, path);
          if (typeof ci === "number")
            i = ci - 1;
          else if (ci === BREAK)
            return BREAK;
          else if (ci === REMOVE) {
            node.items.splice(i, 1);
            i -= 1;
          }
        }
      } else if (isPair(node)) {
        path = Object.freeze(path.concat(node));
        const ck = visit_("key", node.key, visitor, path);
        if (ck === BREAK)
          return BREAK;
        else if (ck === REMOVE)
          node.key = null;
        const cv = visit_("value", node.value, visitor, path);
        if (cv === BREAK)
          return BREAK;
        else if (cv === REMOVE)
          node.value = null;
      }
    }
    return ctrl;
  }
  async function visitAsync(node, visitor) {
    const visitor_ = initVisitor(visitor);
    if (isDocument(node)) {
      const cd = await visitAsync_(null, node.contents, visitor_, Object.freeze([node]));
      if (cd === REMOVE)
        node.contents = null;
    } else
      await visitAsync_(null, node, visitor_, Object.freeze([]));
  }
  visitAsync.BREAK = BREAK;
  visitAsync.SKIP = SKIP;
  visitAsync.REMOVE = REMOVE;
  async function visitAsync_(key, node, visitor, path) {
    const ctrl = await callVisitor(key, node, visitor, path);
    if (isNode(ctrl) || isPair(ctrl)) {
      replaceNode(key, path, ctrl);
      return visitAsync_(key, ctrl, visitor, path);
    }
    if (typeof ctrl !== "symbol") {
      if (isCollection(node)) {
        path = Object.freeze(path.concat(node));
        for (let i = 0; i < node.items.length; ++i) {
          const ci = await visitAsync_(i, node.items[i], visitor, path);
          if (typeof ci === "number")
            i = ci - 1;
          else if (ci === BREAK)
            return BREAK;
          else if (ci === REMOVE) {
            node.items.splice(i, 1);
            i -= 1;
          }
        }
      } else if (isPair(node)) {
        path = Object.freeze(path.concat(node));
        const ck = await visitAsync_("key", node.key, visitor, path);
        if (ck === BREAK)
          return BREAK;
        else if (ck === REMOVE)
          node.key = null;
        const cv = await visitAsync_("value", node.value, visitor, path);
        if (cv === BREAK)
          return BREAK;
        else if (cv === REMOVE)
          node.value = null;
      }
    }
    return ctrl;
  }
  function initVisitor(visitor) {
    if (typeof visitor === "object" && (visitor.Collection || visitor.Node || visitor.Value)) {
      return Object.assign({
        Alias: visitor.Node,
        Map: visitor.Node,
        Scalar: visitor.Node,
        Seq: visitor.Node
      }, visitor.Value && {
        Map: visitor.Value,
        Scalar: visitor.Value,
        Seq: visitor.Value
      }, visitor.Collection && {
        Map: visitor.Collection,
        Seq: visitor.Collection
      }, visitor);
    }
    return visitor;
  }
  function callVisitor(key, node, visitor, path) {
    if (typeof visitor === "function")
      return visitor(key, node, path);
    if (isMap(node))
      return visitor.Map?.(key, node, path);
    if (isSeq(node))
      return visitor.Seq?.(key, node, path);
    if (isPair(node))
      return visitor.Pair?.(key, node, path);
    if (isScalar(node))
      return visitor.Scalar?.(key, node, path);
    if (isAlias(node))
      return visitor.Alias?.(key, node, path);
    return void 0;
  }
  function replaceNode(key, path, node) {
    const parent = path[path.length - 1];
    if (isCollection(parent)) {
      parent.items[key] = node;
    } else if (isPair(parent)) {
      if (key === "key")
        parent.key = node;
      else
        parent.value = node;
    } else if (isDocument(parent)) {
      parent.contents = node;
    } else {
      const pt = isAlias(parent) ? "alias" : "scalar";
      throw new Error(`Cannot replace node with ${pt} parent`);
    }
  }

  // redprompt/node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/browser/dist/doc/directives.js
  var escapeChars = {
    "!": "%21",
    ",": "%2C",
    "[": "%5B",
    "]": "%5D",
    "{": "%7B",
    "}": "%7D"
  };
  var escapeTagName = (tn) => tn.replace(/[!,[\]{}]/g, (ch) => escapeChars[ch]);
  var Directives = class _Directives {
    constructor(yaml, tags) {
      this.docStart = null;
      this.docEnd = false;
      this.yaml = Object.assign({}, _Directives.defaultYaml, yaml);
      this.tags = Object.assign({}, _Directives.defaultTags, tags);
    }
    clone() {
      const copy = new _Directives(this.yaml, this.tags);
      copy.docStart = this.docStart;
      return copy;
    }
    /**
     * During parsing, get a Directives instance for the current document and
     * update the stream state according to the current version's spec.
     */
    atDocument() {
      const res = new _Directives(this.yaml, this.tags);
      switch (this.yaml.version) {
        case "1.1":
          this.atNextDocument = true;
          break;
        case "1.2":
          this.atNextDocument = false;
          this.yaml = {
            explicit: _Directives.defaultYaml.explicit,
            version: "1.2"
          };
          this.tags = Object.assign({}, _Directives.defaultTags);
          break;
      }
      return res;
    }
    /**
     * @param onError - May be called even if the action was successful
     * @returns `true` on success
     */
    add(line, onError) {
      if (this.atNextDocument) {
        this.yaml = { explicit: _Directives.defaultYaml.explicit, version: "1.1" };
        this.tags = Object.assign({}, _Directives.defaultTags);
        this.atNextDocument = false;
      }
      const parts = line.trim().split(/[ \t]+/);
      const name = parts.shift();
      switch (name) {
        case "%TAG": {
          if (parts.length !== 2) {
            onError(0, "%TAG directive should contain exactly two parts");
            if (parts.length < 2)
              return false;
          }
          const [handle, prefix] = parts;
          this.tags[handle] = prefix;
          return true;
        }
        case "%YAML": {
          this.yaml.explicit = true;
          if (parts.length !== 1) {
            onError(0, "%YAML directive should contain exactly one part");
            return false;
          }
          const [version] = parts;
          if (version === "1.1" || version === "1.2") {
            this.yaml.version = version;
            return true;
          } else {
            const isValid = /^\d+\.\d+$/.test(version);
            onError(6, `Unsupported YAML version ${version}`, isValid);
            return false;
          }
        }
        default:
          onError(0, `Unknown directive ${name}`, true);
          return false;
      }
    }
    /**
     * Resolves a tag, matching handles to those defined in %TAG directives.
     *
     * @returns Resolved tag, which may also be the non-specific tag `'!'` or a
     *   `'!local'` tag, or `null` if unresolvable.
     */
    tagName(source, onError) {
      if (source === "!")
        return "!";
      if (source[0] !== "!") {
        onError(`Not a valid tag: ${source}`);
        return null;
      }
      if (source[1] === "<") {
        const verbatim = source.slice(2, -1);
        if (verbatim === "!" || verbatim === "!!") {
          onError(`Verbatim tags aren't resolved, so ${source} is invalid.`);
          return null;
        }
        if (source[source.length - 1] !== ">")
          onError("Verbatim tags must end with a >");
        return verbatim;
      }
      const [, handle, suffix] = source.match(/^(.*!)([^!]*)$/s);
      if (!suffix)
        onError(`The ${source} tag has no suffix`);
      const prefix = this.tags[handle];
      if (prefix) {
        try {
          return prefix + decodeURIComponent(suffix);
        } catch (error) {
          onError(String(error));
          return null;
        }
      }
      if (handle === "!")
        return source;
      onError(`Could not resolve tag: ${source}`);
      return null;
    }
    /**
     * Given a fully resolved tag, returns its printable string form,
     * taking into account current tag prefixes and defaults.
     */
    tagString(tag) {
      for (const [handle, prefix] of Object.entries(this.tags)) {
        if (tag.startsWith(prefix))
          return handle + escapeTagName(tag.substring(prefix.length));
      }
      return tag[0] === "!" ? tag : `!<${tag}>`;
    }
    toString(doc) {
      const lines = this.yaml.explicit ? [`%YAML ${this.yaml.version || "1.2"}`] : [];
      const tagEntries = Object.entries(this.tags);
      let tagNames;
      if (doc && tagEntries.length > 0 && isNode(doc.contents)) {
        const tags = {};
        visit(doc.contents, (_key, node) => {
          if (isNode(node) && node.tag)
            tags[node.tag] = true;
        });
        tagNames = Object.keys(tags);
      } else
        tagNames = [];
      for (const [handle, prefix] of tagEntries) {
        if (handle === "!!" && prefix === "tag:yaml.org,2002:")
          continue;
        if (!doc || tagNames.some((tn) => tn.startsWith(prefix)))
          lines.push(`%TAG ${handle} ${prefix}`);
      }
      return lines.join("\n");
    }
  };
  Directives.defaultYaml = { explicit: false, version: "1.2" };
  Directives.defaultTags = { "!!": "tag:yaml.org,2002:" };

  // redprompt/node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/browser/dist/doc/anchors.js
  function anchorIsValid(anchor) {
    if (/[\x00-\x19\s,[\]{}]/.test(anchor)) {
      const sa = JSON.stringify(anchor);
      const msg = `Anchor must not contain whitespace or control characters: ${sa}`;
      throw new Error(msg);
    }
    return true;
  }

  // redprompt/node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/browser/dist/doc/applyReviver.js
  function applyReviver(reviver, obj, key, val) {
    if (val && typeof val === "object") {
      if (Array.isArray(val)) {
        for (let i = 0, len = val.length; i < len; ++i) {
          const v0 = val[i];
          const v1 = applyReviver(reviver, val, String(i), v0);
          if (v1 === void 0)
            delete val[i];
          else if (v1 !== v0)
            val[i] = v1;
        }
      } else if (val instanceof Map) {
        for (const k of Array.from(val.keys())) {
          const v0 = val.get(k);
          const v1 = applyReviver(reviver, val, k, v0);
          if (v1 === void 0)
            val.delete(k);
          else if (v1 !== v0)
            val.set(k, v1);
        }
      } else if (val instanceof Set) {
        for (const v0 of Array.from(val)) {
          const v1 = applyReviver(reviver, val, v0, v0);
          if (v1 === void 0)
            val.delete(v0);
          else if (v1 !== v0) {
            val.delete(v0);
            val.add(v1);
          }
        }
      } else {
        for (const [k, v0] of Object.entries(val)) {
          const v1 = applyReviver(reviver, val, k, v0);
          if (v1 === void 0)
            delete val[k];
          else if (v1 !== v0)
            val[k] = v1;
        }
      }
    }
    return reviver.call(obj, key, val);
  }

  // redprompt/node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/browser/dist/nodes/toJS.js
  function toJS(value, arg, ctx) {
    if (Array.isArray(value))
      return value.map((v, i) => toJS(v, String(i), ctx));
    if (value && typeof value.toJSON === "function") {
      if (!ctx || !hasAnchor(value))
        return value.toJSON(arg, ctx);
      const data = { aliasCount: 0, count: 1, res: void 0 };
      ctx.anchors.set(value, data);
      ctx.onCreate = (res2) => {
        data.res = res2;
        delete ctx.onCreate;
      };
      const res = value.toJSON(arg, ctx);
      if (ctx.onCreate)
        ctx.onCreate(res);
      return res;
    }
    if (typeof value === "bigint" && !ctx?.keep)
      return Number(value);
    return value;
  }

  // redprompt/node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/browser/dist/nodes/Node.js
  var NodeBase = class {
    constructor(type) {
      Object.defineProperty(this, NODE_TYPE, { value: type });
    }
    /** Create a copy of this node.  */
    clone() {
      const copy = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
      if (this.range)
        copy.range = this.range.slice();
      return copy;
    }
    /** A plain JavaScript representation of this node. */
    toJS(doc, { mapAsMap, maxAliasCount, onAnchor, reviver } = {}) {
      if (!isDocument(doc))
        throw new TypeError("A document argument is required");
      const ctx = {
        anchors: /* @__PURE__ */ new Map(),
        doc,
        keep: true,
        mapAsMap: mapAsMap === true,
        mapKeyWarned: false,
        maxAliasCount: typeof maxAliasCount === "number" ? maxAliasCount : 100
      };
      const res = toJS(this, "", ctx);
      if (typeof onAnchor === "function")
        for (const { count, res: res2 } of ctx.anchors.values())
          onAnchor(res2, count);
      return typeof reviver === "function" ? applyReviver(reviver, { "": res }, "", res) : res;
    }
  };

  // redprompt/node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/browser/dist/nodes/Alias.js
  var Alias = class extends NodeBase {
    constructor(source) {
      super(ALIAS);
      this.source = source;
      Object.defineProperty(this, "tag", {
        set() {
          throw new Error("Alias nodes cannot have tags");
        }
      });
    }
    /**
     * Resolve the value of this alias within `doc`, finding the last
     * instance of the `source` anchor before this node.
     */
    resolve(doc, ctx) {
      if (ctx?.maxAliasCount === 0)
        throw new ReferenceError("Alias resolution is disabled");
      let nodes;
      if (ctx?.aliasResolveCache) {
        nodes = ctx.aliasResolveCache;
      } else {
        nodes = [];
        visit(doc, {
          Node: (_key, node) => {
            if (isAlias(node) || hasAnchor(node))
              nodes.push(node);
          }
        });
        if (ctx)
          ctx.aliasResolveCache = nodes;
      }
      let found = void 0;
      for (const node of nodes) {
        if (node === this)
          break;
        if (node.anchor === this.source)
          found = node;
      }
      if (found && ctx) {
        const { anchors, doc: doc2, maxAliasCount } = ctx;
        let data = anchors.get(found);
        if (!data) {
          toJS(found, null, ctx);
          data = anchors.get(found);
        }
        if (data?.res === void 0) {
          const msg = "This should not happen: Alias anchor was not resolved?";
          throw new ReferenceError(msg);
        }
        if (maxAliasCount >= 0) {
          data.count += 1;
          if (data.aliasCount === 0)
            data.aliasCount = getAliasCount(doc2, found, anchors);
          if (data.count * data.aliasCount > maxAliasCount) {
            const msg = "Excessive alias count indicates a resource exhaustion attack";
            throw new ReferenceError(msg);
          }
        }
      }
      return found;
    }
    toJSON(_arg, ctx) {
      if (!ctx)
        return { source: this.source };
      const source = this.resolve(ctx.doc, ctx);
      if (!source) {
        const msg = `Unresolved alias (the anchor must be set before the alias): ${this.source}`;
        throw new ReferenceError(msg);
      }
      return ctx.anchors.get(source).res;
    }
    toString(ctx, _onComment, _onChompKeep) {
      const src = `*${this.source}`;
      if (ctx) {
        anchorIsValid(this.source);
        if (ctx.options.verifyAliasOrder && !ctx.anchors.has(this.source)) {
          const msg = `Unresolved alias (the anchor must be set before the alias): ${this.source}`;
          throw new Error(msg);
        }
        if (ctx.implicitKey)
          return `${src} `;
      }
      return src;
    }
  };
  function getAliasCount(doc, node, anchors) {
    if (isAlias(node)) {
      const source = node.resolve(doc);
      const anchor = anchors && source && anchors.get(source);
      return anchor ? anchor.count * anchor.aliasCount : 0;
    } else if (isCollection(node)) {
      let count = 0;
      for (const item of node.items) {
        const c = getAliasCount(doc, item, anchors);
        if (c > count)
          count = c;
      }
      return count;
    } else if (isPair(node)) {
      const kc = getAliasCount(doc, node.key, anchors);
      const vc = getAliasCount(doc, node.value, anchors);
      return Math.max(kc, vc);
    }
    return 1;
  }

  // redprompt/node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/browser/dist/nodes/Scalar.js
  var isScalarValue = (value) => !value || typeof value !== "function" && typeof value !== "object";
  var Scalar = class extends NodeBase {
    constructor(value) {
      super(SCALAR);
      this.value = value;
    }
    toJSON(arg, ctx) {
      return ctx?.keep ? this.value : toJS(this.value, arg, ctx);
    }
    toString() {
      return String(this.value);
    }
  };
  Scalar.BLOCK_FOLDED = "BLOCK_FOLDED";
  Scalar.BLOCK_LITERAL = "BLOCK_LITERAL";
  Scalar.PLAIN = "PLAIN";
  Scalar.QUOTE_DOUBLE = "QUOTE_DOUBLE";
  Scalar.QUOTE_SINGLE = "QUOTE_SINGLE";

  // redprompt/node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/browser/dist/doc/createNode.js
  var defaultTagPrefix = "tag:yaml.org,2002:";
  function findTagObject(value, tagName, tags) {
    if (tagName) {
      const match = tags.filter((t) => t.tag === tagName);
      const tagObj = match.find((t) => !t.format) ?? match[0];
      if (!tagObj)
        throw new Error(`Tag ${tagName} not found`);
      return tagObj;
    }
    return tags.find((t) => t.identify?.(value) && !t.format);
  }
  function createNode(value, tagName, ctx) {
    if (isDocument(value))
      value = value.contents;
    if (isNode(value))
      return value;
    if (isPair(value)) {
      const map2 = ctx.schema[MAP].createNode?.(ctx.schema, null, ctx);
      map2.items.push(value);
      return map2;
    }
    if (value instanceof String || value instanceof Number || value instanceof Boolean || typeof BigInt !== "undefined" && value instanceof BigInt) {
      value = value.valueOf();
    }
    const { aliasDuplicateObjects, onAnchor, onTagObj, schema: schema4, sourceObjects } = ctx;
    let ref = void 0;
    if (aliasDuplicateObjects && value && typeof value === "object") {
      ref = sourceObjects.get(value);
      if (ref) {
        ref.anchor ?? (ref.anchor = onAnchor(value));
        return new Alias(ref.anchor);
      } else {
        ref = { anchor: null, node: null };
        sourceObjects.set(value, ref);
      }
    }
    if (tagName?.startsWith("!!"))
      tagName = defaultTagPrefix + tagName.slice(2);
    let tagObj = findTagObject(value, tagName, schema4.tags);
    if (!tagObj) {
      if (value && typeof value.toJSON === "function") {
        value = value.toJSON();
      }
      if (!value || typeof value !== "object") {
        const node2 = new Scalar(value);
        if (ref)
          ref.node = node2;
        return node2;
      }
      tagObj = value instanceof Map ? schema4[MAP] : Symbol.iterator in Object(value) ? schema4[SEQ] : schema4[MAP];
    }
    if (onTagObj) {
      onTagObj(tagObj);
      delete ctx.onTagObj;
    }
    const node = tagObj?.createNode ? tagObj.createNode(ctx.schema, value, ctx) : typeof tagObj?.nodeClass?.from === "function" ? tagObj.nodeClass.from(ctx.schema, value, ctx) : new Scalar(value);
    if (tagName)
      node.tag = tagName;
    else if (!tagObj.default)
      node.tag = tagObj.tag;
    if (ref)
      ref.node = node;
    return node;
  }

  // redprompt/node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/browser/dist/nodes/Collection.js
  function collectionFromPath(schema4, path, value) {
    let v = value;
    for (let i = path.length - 1; i >= 0; --i) {
      const k = path[i];
      if (typeof k === "number" && Number.isInteger(k) && k >= 0) {
        const a = [];
        a[k] = v;
        v = a;
      } else {
        v = /* @__PURE__ */ new Map([[k, v]]);
      }
    }
    return createNode(v, void 0, {
      aliasDuplicateObjects: false,
      keepUndefined: false,
      onAnchor: () => {
        throw new Error("This should not happen, please report a bug.");
      },
      schema: schema4,
      sourceObjects: /* @__PURE__ */ new Map()
    });
  }
  var isEmptyPath = (path) => path == null || typeof path === "object" && !!path[Symbol.iterator]().next().done;
  var Collection = class extends NodeBase {
    constructor(type, schema4) {
      super(type);
      Object.defineProperty(this, "schema", {
        value: schema4,
        configurable: true,
        enumerable: false,
        writable: true
      });
    }
    /**
     * Create a copy of this collection.
     *
     * @param schema - If defined, overwrites the original's schema
     */
    clone(schema4) {
      const copy = Object.create(Object.getPrototypeOf(this), Object.getOwnPropertyDescriptors(this));
      if (schema4)
        copy.schema = schema4;
      copy.items = copy.items.map((it) => isNode(it) || isPair(it) ? it.clone(schema4) : it);
      if (this.range)
        copy.range = this.range.slice();
      return copy;
    }
    /**
     * Adds a value to the collection. For `!!map` and `!!omap` the value must
     * be a Pair instance or a `{ key, value }` object, which may not have a key
     * that already exists in the map.
     */
    addIn(path, value) {
      if (isEmptyPath(path))
        this.add(value);
      else {
        const [key, ...rest] = path;
        const node = this.get(key, true);
        if (isCollection(node))
          node.addIn(rest, value);
        else if (node === void 0 && this.schema)
          this.set(key, collectionFromPath(this.schema, rest, value));
        else
          throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
      }
    }
    /**
     * Removes a value from the collection.
     * @returns `true` if the item was found and removed.
     */
    deleteIn(path) {
      const [key, ...rest] = path;
      if (rest.length === 0)
        return this.delete(key);
      const node = this.get(key, true);
      if (isCollection(node))
        return node.deleteIn(rest);
      else
        throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
    }
    /**
     * Returns item at `key`, or `undefined` if not found. By default unwraps
     * scalar values from their surrounding node; to disable set `keepScalar` to
     * `true` (collections are always returned intact).
     */
    getIn(path, keepScalar) {
      const [key, ...rest] = path;
      const node = this.get(key, true);
      if (rest.length === 0)
        return !keepScalar && isScalar(node) ? node.value : node;
      else
        return isCollection(node) ? node.getIn(rest, keepScalar) : void 0;
    }
    hasAllNullValues(allowScalar) {
      return this.items.every((node) => {
        if (!isPair(node))
          return false;
        const n = node.value;
        return n == null || allowScalar && isScalar(n) && n.value == null && !n.commentBefore && !n.comment && !n.tag;
      });
    }
    /**
     * Checks if the collection includes a value with the key `key`.
     */
    hasIn(path) {
      const [key, ...rest] = path;
      if (rest.length === 0)
        return this.has(key);
      const node = this.get(key, true);
      return isCollection(node) ? node.hasIn(rest) : false;
    }
    /**
     * Sets a value in this collection. For `!!set`, `value` needs to be a
     * boolean to add/remove the item from the set.
     */
    setIn(path, value) {
      const [key, ...rest] = path;
      if (rest.length === 0) {
        this.set(key, value);
      } else {
        const node = this.get(key, true);
        if (isCollection(node))
          node.setIn(rest, value);
        else if (node === void 0 && this.schema)
          this.set(key, collectionFromPath(this.schema, rest, value));
        else
          throw new Error(`Expected YAML collection at ${key}. Remaining path: ${rest}`);
      }
    }
  };

  // redprompt/node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/browser/dist/stringify/stringifyComment.js
  var stringifyComment = (str) => str.replace(/^(?!$)(?: $)?/gm, "#");
  function indentComment(comment, indent) {
    if (/^\n+$/.test(comment))
      return comment.substring(1);
    return indent ? comment.replace(/^(?! *$)/gm, indent) : comment;
  }
  var lineComment = (str, indent, comment) => str.endsWith("\n") ? indentComment(comment, indent) : comment.includes("\n") ? "\n" + indentComment(comment, indent) : (str.endsWith(" ") ? "" : " ") + comment;

  // redprompt/node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/browser/dist/stringify/foldFlowLines.js
  var FOLD_FLOW = "flow";
  var FOLD_BLOCK = "block";
  var FOLD_QUOTED = "quoted";
  function foldFlowLines(text, indent, mode = "flow", { indentAtStart, lineWidth = 80, minContentWidth = 20, onFold, onOverflow } = {}) {
    if (!lineWidth || lineWidth < 0)
      return text;
    if (lineWidth < minContentWidth)
      minContentWidth = 0;
    const endStep = Math.max(1 + minContentWidth, 1 + lineWidth - indent.length);
    if (text.length <= endStep)
      return text;
    const folds = [];
    const escapedFolds = {};
    let end = lineWidth - indent.length;
    if (typeof indentAtStart === "number") {
      if (indentAtStart > lineWidth - Math.max(2, minContentWidth))
        folds.push(0);
      else
        end = lineWidth - indentAtStart;
    }
    let split = void 0;
    let prev = void 0;
    let overflow = false;
    let i = -1;
    let escStart = -1;
    let escEnd = -1;
    if (mode === FOLD_BLOCK) {
      i = consumeMoreIndentedLines(text, i, indent.length);
      if (i !== -1)
        end = i + endStep;
    }
    for (let ch; ch = text[i += 1]; ) {
      if (mode === FOLD_QUOTED && ch === "\\") {
        escStart = i;
        switch (text[i + 1]) {
          case "x":
            i += 3;
            break;
          case "u":
            i += 5;
            break;
          case "U":
            i += 9;
            break;
          default:
            i += 1;
        }
        escEnd = i;
      }
      if (ch === "\n") {
        if (mode === FOLD_BLOCK)
          i = consumeMoreIndentedLines(text, i, indent.length);
        end = i + indent.length + endStep;
        split = void 0;
      } else {
        if (ch === " " && prev && prev !== " " && prev !== "\n" && prev !== "	") {
          const next = text[i + 1];
          if (next && next !== " " && next !== "\n" && next !== "	")
            split = i;
        }
        if (i >= end) {
          if (split) {
            folds.push(split);
            end = split + endStep;
            split = void 0;
          } else if (mode === FOLD_QUOTED) {
            while (prev === " " || prev === "	") {
              prev = ch;
              ch = text[i += 1];
              overflow = true;
            }
            const j = i > escEnd + 1 ? i - 2 : escStart - 1;
            if (escapedFolds[j])
              return text;
            folds.push(j);
            escapedFolds[j] = true;
            end = j + endStep;
            split = void 0;
          } else {
            overflow = true;
          }
        }
      }
      prev = ch;
    }
    if (overflow && onOverflow)
      onOverflow();
    if (folds.length === 0)
      return text;
    if (onFold)
      onFold();
    let res = text.slice(0, folds[0]);
    for (let i2 = 0; i2 < folds.length; ++i2) {
      const fold = folds[i2];
      const end2 = folds[i2 + 1] || text.length;
      if (fold === 0)
        res = `
${indent}${text.slice(0, end2)}`;
      else {
        if (mode === FOLD_QUOTED && escapedFolds[fold])
          res += `${text[fold]}\\`;
        res += `
${indent}${text.slice(fold + 1, end2)}`;
      }
    }
    return res;
  }
  function consumeMoreIndentedLines(text, i, indent) {
    let end = i;
    let start2 = i + 1;
    let ch = text[start2];
    while (ch === " " || ch === "	") {
      if (i < start2 + indent) {
        ch = text[++i];
      } else {
        do {
          ch = text[++i];
        } while (ch && ch !== "\n");
        end = i;
        start2 = i + 1;
        ch = text[start2];
      }
    }
    return end;
  }

  // redprompt/node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/browser/dist/stringify/stringifyString.js
  var getFoldOptions = (ctx, isBlock) => ({
    indentAtStart: isBlock ? ctx.indent.length : ctx.indentAtStart,
    lineWidth: ctx.options.lineWidth,
    minContentWidth: ctx.options.minContentWidth
  });
  var containsDocumentMarker = (str) => /^(%|---|\.\.\.)/m.test(str);
  function lineLengthOverLimit(str, lineWidth, indentLength) {
    if (!lineWidth || lineWidth < 0)
      return false;
    const limit = lineWidth - indentLength;
    const strLen = str.length;
    if (strLen <= limit)
      return false;
    for (let i = 0, start2 = 0; i < strLen; ++i) {
      if (str[i] === "\n") {
        if (i - start2 > limit)
          return true;
        start2 = i + 1;
        if (strLen - start2 <= limit)
          return false;
      }
    }
    return true;
  }
  function doubleQuotedString(value, ctx) {
    const json = JSON.stringify(value);
    if (ctx.options.doubleQuotedAsJSON)
      return json;
    const { implicitKey } = ctx;
    const minMultiLineLength = ctx.options.doubleQuotedMinMultiLineLength;
    const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
    let str = "";
    let start2 = 0;
    for (let i = 0, ch = json[i]; ch; ch = json[++i]) {
      if (ch === " " && json[i + 1] === "\\" && json[i + 2] === "n") {
        str += json.slice(start2, i) + "\\ ";
        i += 1;
        start2 = i;
        ch = "\\";
      }
      if (ch === "\\")
        switch (json[i + 1]) {
          case "u":
            {
              str += json.slice(start2, i);
              const code = json.substr(i + 2, 4);
              switch (code) {
                case "0000":
                  str += "\\0";
                  break;
                case "0007":
                  str += "\\a";
                  break;
                case "000b":
                  str += "\\v";
                  break;
                case "001b":
                  str += "\\e";
                  break;
                case "0085":
                  str += "\\N";
                  break;
                case "00a0":
                  str += "\\_";
                  break;
                case "2028":
                  str += "\\L";
                  break;
                case "2029":
                  str += "\\P";
                  break;
                default:
                  if (code.substr(0, 2) === "00")
                    str += "\\x" + code.substr(2);
                  else
                    str += json.substr(i, 6);
              }
              i += 5;
              start2 = i + 1;
            }
            break;
          case "n":
            if (implicitKey || json[i + 2] === '"' || json.length < minMultiLineLength) {
              i += 1;
            } else {
              str += json.slice(start2, i) + "\n\n";
              while (json[i + 2] === "\\" && json[i + 3] === "n" && json[i + 4] !== '"') {
                str += "\n";
                i += 2;
              }
              str += indent;
              if (json[i + 2] === " ")
                str += "\\";
              i += 1;
              start2 = i + 1;
            }
            break;
          default:
            i += 1;
        }
    }
    str = start2 ? str + json.slice(start2) : json;
    return implicitKey ? str : foldFlowLines(str, indent, FOLD_QUOTED, getFoldOptions(ctx, false));
  }
  function singleQuotedString(value, ctx) {
    if (ctx.options.singleQuote === false || ctx.implicitKey && value.includes("\n") || /[ \t]\n|\n[ \t]/.test(value))
      return doubleQuotedString(value, ctx);
    const indent = ctx.indent || (containsDocumentMarker(value) ? "  " : "");
    const res = "'" + value.replace(/'/g, "''").replace(/\n+/g, `$&
${indent}`) + "'";
    return ctx.implicitKey ? res : foldFlowLines(res, indent, FOLD_FLOW, getFoldOptions(ctx, false));
  }
  function quotedString(value, ctx) {
    const { singleQuote } = ctx.options;
    let qs;
    if (singleQuote === false)
      qs = doubleQuotedString;
    else {
      const hasDouble = value.includes('"');
      const hasSingle = value.includes("'");
      if (hasDouble && !hasSingle)
        qs = singleQuotedString;
      else if (hasSingle && !hasDouble)
        qs = doubleQuotedString;
      else
        qs = singleQuote ? singleQuotedString : doubleQuotedString;
    }
    return qs(value, ctx);
  }
  var blockEndNewlines;
  try {
    blockEndNewlines = new RegExp("(^|(?<!\n))\n+(?!\n|$)", "g");
  } catch {
    blockEndNewlines = /\n+(?!\n|$)/g;
  }
  function blockString({ comment, type, value }, ctx, onComment, onChompKeep) {
    const { blockQuote, commentString, lineWidth } = ctx.options;
    if (!blockQuote || /\n[\t ]+$/.test(value)) {
      return quotedString(value, ctx);
    }
    const indent = ctx.indent || (ctx.forceBlockIndent || containsDocumentMarker(value) ? "  " : "");
    const literal = blockQuote === "literal" ? true : blockQuote === "folded" || type === Scalar.BLOCK_FOLDED ? false : type === Scalar.BLOCK_LITERAL ? true : !lineLengthOverLimit(value, lineWidth, indent.length);
    if (!value)
      return literal ? "|\n" : ">\n";
    let chomp;
    let endStart;
    for (endStart = value.length; endStart > 0; --endStart) {
      const ch = value[endStart - 1];
      if (ch !== "\n" && ch !== "	" && ch !== " ")
        break;
    }
    let end = value.substring(endStart);
    const endNlPos = end.indexOf("\n");
    if (endNlPos === -1) {
      chomp = "-";
    } else if (value === end || endNlPos !== end.length - 1) {
      chomp = "+";
      if (onChompKeep)
        onChompKeep();
    } else {
      chomp = "";
    }
    if (end) {
      value = value.slice(0, -end.length);
      if (end[end.length - 1] === "\n")
        end = end.slice(0, -1);
      end = end.replace(blockEndNewlines, `$&${indent}`);
    }
    let startWithSpace = false;
    let startEnd;
    let startNlPos = -1;
    for (startEnd = 0; startEnd < value.length; ++startEnd) {
      const ch = value[startEnd];
      if (ch === " ")
        startWithSpace = true;
      else if (ch === "\n")
        startNlPos = startEnd;
      else
        break;
    }
    let start2 = value.substring(0, startNlPos < startEnd ? startNlPos + 1 : startEnd);
    if (start2) {
      value = value.substring(start2.length);
      start2 = start2.replace(/\n+/g, `$&${indent}`);
    }
    const indentSize = indent ? "2" : "1";
    let header = (startWithSpace ? indentSize : "") + chomp;
    if (comment) {
      header += " " + commentString(comment.replace(/ ?[\r\n]+/g, " "));
      if (onComment)
        onComment();
    }
    if (!literal) {
      const foldedValue = value.replace(/\n+/g, "\n$&").replace(/(?:^|\n)([\t ].*)(?:([\n\t ]*)\n(?![\n\t ]))?/g, "$1$2").replace(/\n+/g, `$&${indent}`);
      let literalFallback = false;
      const foldOptions = getFoldOptions(ctx, true);
      if (blockQuote !== "folded" && type !== Scalar.BLOCK_FOLDED) {
        foldOptions.onOverflow = () => {
          literalFallback = true;
        };
      }
      const body = foldFlowLines(`${start2}${foldedValue}${end}`, indent, FOLD_BLOCK, foldOptions);
      if (!literalFallback)
        return `>${header}
${indent}${body}`;
    }
    value = value.replace(/\n+/g, `$&${indent}`);
    return `|${header}
${indent}${start2}${value}${end}`;
  }
  function plainString(item, ctx, onComment, onChompKeep) {
    const { type, value } = item;
    const { actualString, implicitKey, indent, indentStep, inFlow } = ctx;
    if (implicitKey && value.includes("\n") || inFlow && /[[\]{},]/.test(value)) {
      return quotedString(value, ctx);
    }
    if (/^[\n\t ,[\]{}#&*!|>'"%@`]|^[?-]$|^[?-][ \t]|[\n:][ \t]|[ \t]\n|[\n\t ]#|[\n\t :]$/.test(value)) {
      return implicitKey || inFlow || !value.includes("\n") ? quotedString(value, ctx) : blockString(item, ctx, onComment, onChompKeep);
    }
    if (!implicitKey && !inFlow && type !== Scalar.PLAIN && value.includes("\n")) {
      return blockString(item, ctx, onComment, onChompKeep);
    }
    if (containsDocumentMarker(value)) {
      if (indent === "") {
        ctx.forceBlockIndent = true;
        return blockString(item, ctx, onComment, onChompKeep);
      } else if (implicitKey && indent === indentStep) {
        return quotedString(value, ctx);
      }
    }
    const str = value.replace(/\n+/g, `$&
${indent}`);
    if (actualString) {
      const test = (tag) => tag.default && tag.tag !== "tag:yaml.org,2002:str" && tag.test?.test(str);
      const { compat, tags } = ctx.doc.schema;
      if (tags.some(test) || compat?.some(test))
        return quotedString(value, ctx);
    }
    return implicitKey ? str : foldFlowLines(str, indent, FOLD_FLOW, getFoldOptions(ctx, false));
  }
  function stringifyString(item, ctx, onComment, onChompKeep) {
    const { implicitKey, inFlow } = ctx;
    const ss = typeof item.value === "string" ? item : Object.assign({}, item, { value: String(item.value) });
    let { type } = item;
    if (type !== Scalar.QUOTE_DOUBLE) {
      if (/[\x00-\x08\x0b-\x1f\x7f-\x9f\u{D800}-\u{DFFF}]/u.test(ss.value))
        type = Scalar.QUOTE_DOUBLE;
    }
    const _stringify = (_type) => {
      switch (_type) {
        case Scalar.BLOCK_FOLDED:
        case Scalar.BLOCK_LITERAL:
          return implicitKey || inFlow ? quotedString(ss.value, ctx) : blockString(ss, ctx, onComment, onChompKeep);
        case Scalar.QUOTE_DOUBLE:
          return doubleQuotedString(ss.value, ctx);
        case Scalar.QUOTE_SINGLE:
          return singleQuotedString(ss.value, ctx);
        case Scalar.PLAIN:
          return plainString(ss, ctx, onComment, onChompKeep);
        default:
          return null;
      }
    };
    let res = _stringify(type);
    if (res === null) {
      const { defaultKeyType, defaultStringType } = ctx.options;
      const t = implicitKey && defaultKeyType || defaultStringType;
      res = _stringify(t);
      if (res === null)
        throw new Error(`Unsupported default string type ${t}`);
    }
    return res;
  }

  // redprompt/node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/browser/dist/stringify/stringify.js
  function createStringifyContext(doc, options) {
    const opt = Object.assign({
      blockQuote: true,
      commentString: stringifyComment,
      defaultKeyType: null,
      defaultStringType: "PLAIN",
      directives: null,
      doubleQuotedAsJSON: false,
      doubleQuotedMinMultiLineLength: 40,
      falseStr: "false",
      flowCollectionPadding: true,
      indentSeq: true,
      lineWidth: 80,
      minContentWidth: 20,
      nullStr: "null",
      simpleKeys: false,
      singleQuote: null,
      trailingComma: false,
      trueStr: "true",
      verifyAliasOrder: true
    }, doc.schema.toStringOptions, options);
    let inFlow;
    switch (opt.collectionStyle) {
      case "block":
        inFlow = false;
        break;
      case "flow":
        inFlow = true;
        break;
      default:
        inFlow = null;
    }
    return {
      anchors: /* @__PURE__ */ new Set(),
      doc,
      flowCollectionPadding: opt.flowCollectionPadding ? " " : "",
      indent: "",
      indentStep: typeof opt.indent === "number" ? " ".repeat(opt.indent) : "  ",
      inFlow,
      options: opt
    };
  }
  function getTagObject(tags, item) {
    if (item.tag) {
      const match = tags.filter((t) => t.tag === item.tag);
      if (match.length > 0)
        return match.find((t) => t.format === item.format) ?? match[0];
    }
    let tagObj = void 0;
    let obj;
    if (isScalar(item)) {
      obj = item.value;
      let match = tags.filter((t) => t.identify?.(obj));
      if (match.length > 1) {
        const testMatch = match.filter((t) => t.test);
        if (testMatch.length > 0)
          match = testMatch;
      }
      tagObj = match.find((t) => t.format === item.format) ?? match.find((t) => !t.format);
    } else {
      obj = item;
      tagObj = tags.find((t) => t.nodeClass && obj instanceof t.nodeClass);
    }
    if (!tagObj) {
      const name = obj?.constructor?.name ?? (obj === null ? "null" : typeof obj);
      throw new Error(`Tag not resolved for ${name} value`);
    }
    return tagObj;
  }
  function stringifyProps(node, tagObj, { anchors, doc }) {
    if (!doc.directives)
      return "";
    const props = [];
    const anchor = (isScalar(node) || isCollection(node)) && node.anchor;
    if (anchor && anchorIsValid(anchor)) {
      anchors.add(anchor);
      props.push(`&${anchor}`);
    }
    const tag = node.tag ?? (tagObj.default ? null : tagObj.tag);
    if (tag)
      props.push(doc.directives.tagString(tag));
    return props.join(" ");
  }
  function stringify(item, ctx, onComment, onChompKeep) {
    if (isPair(item))
      return item.toString(ctx, onComment, onChompKeep);
    if (isAlias(item)) {
      if (ctx.doc.directives)
        return item.toString(ctx);
      if (ctx.resolvedAliases?.has(item)) {
        throw new TypeError(`Cannot stringify circular structure without alias nodes`);
      } else {
        if (ctx.resolvedAliases)
          ctx.resolvedAliases.add(item);
        else
          ctx.resolvedAliases = /* @__PURE__ */ new Set([item]);
        item = item.resolve(ctx.doc);
      }
    }
    let tagObj = void 0;
    const node = isNode(item) ? item : ctx.doc.createNode(item, { onTagObj: (o) => tagObj = o });
    tagObj ?? (tagObj = getTagObject(ctx.doc.schema.tags, node));
    const props = stringifyProps(node, tagObj, ctx);
    if (props.length > 0)
      ctx.indentAtStart = (ctx.indentAtStart ?? 0) + props.length + 1;
    const str = typeof tagObj.stringify === "function" ? tagObj.stringify(node, ctx, onComment, onChompKeep) : isScalar(node) ? stringifyString(node, ctx, onComment, onChompKeep) : node.toString(ctx, onComment, onChompKeep);
    if (!props)
      return str;
    return isScalar(node) || str[0] === "{" || str[0] === "[" ? `${props} ${str}` : `${props}
${ctx.indent}${str}`;
  }

  // redprompt/node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/browser/dist/stringify/stringifyPair.js
  function stringifyPair({ key, value }, ctx, onComment, onChompKeep) {
    const { allNullValues, doc, indent, indentStep, options: { commentString, indentSeq, simpleKeys } } = ctx;
    let keyComment = isNode(key) && key.comment || null;
    if (simpleKeys) {
      if (keyComment) {
        throw new Error("With simple keys, key nodes cannot have comments");
      }
      if (isCollection(key) || !isNode(key) && typeof key === "object") {
        const msg = "With simple keys, collection cannot be used as a key value";
        throw new Error(msg);
      }
    }
    let explicitKey = !simpleKeys && (!key || keyComment && value == null && !ctx.inFlow || isCollection(key) || (isScalar(key) ? key.type === Scalar.BLOCK_FOLDED || key.type === Scalar.BLOCK_LITERAL : typeof key === "object"));
    ctx = Object.assign({}, ctx, {
      allNullValues: false,
      implicitKey: !explicitKey && (simpleKeys || !allNullValues),
      indent: indent + indentStep
    });
    let keyCommentDone = false;
    let chompKeep = false;
    let str = stringify(key, ctx, () => keyCommentDone = true, () => chompKeep = true);
    if (!explicitKey && !ctx.inFlow && str.length > 1024) {
      if (simpleKeys)
        throw new Error("With simple keys, single line scalar must not span more than 1024 characters");
      explicitKey = true;
    }
    if (ctx.inFlow) {
      if (allNullValues || value == null) {
        if (keyCommentDone && onComment)
          onComment();
        return str === "" ? "?" : explicitKey ? `? ${str}` : str;
      }
    } else if (allNullValues && !simpleKeys || value == null && explicitKey) {
      str = `? ${str}`;
      if (keyComment && !keyCommentDone) {
        str += lineComment(str, ctx.indent, commentString(keyComment));
      } else if (chompKeep && onChompKeep)
        onChompKeep();
      return str;
    }
    if (keyCommentDone)
      keyComment = null;
    if (explicitKey) {
      if (keyComment)
        str += lineComment(str, ctx.indent, commentString(keyComment));
      str = `? ${str}
${indent}:`;
    } else {
      str = `${str}:`;
      if (keyComment)
        str += lineComment(str, ctx.indent, commentString(keyComment));
    }
    let vsb, vcb, valueComment;
    if (isNode(value)) {
      vsb = !!value.spaceBefore;
      vcb = value.commentBefore;
      valueComment = value.comment;
    } else {
      vsb = false;
      vcb = null;
      valueComment = null;
      if (value && typeof value === "object")
        value = doc.createNode(value);
    }
    ctx.implicitKey = false;
    if (!explicitKey && !keyComment && isScalar(value))
      ctx.indentAtStart = str.length + 1;
    chompKeep = false;
    if (!indentSeq && indentStep.length >= 2 && !ctx.inFlow && !explicitKey && isSeq(value) && !value.flow && !value.tag && !value.anchor) {
      ctx.indent = ctx.indent.substring(2);
    }
    let valueCommentDone = false;
    const valueStr = stringify(value, ctx, () => valueCommentDone = true, () => chompKeep = true);
    let ws = " ";
    if (keyComment || vsb || vcb) {
      ws = vsb ? "\n" : "";
      if (vcb) {
        const cs = commentString(vcb);
        ws += `
${indentComment(cs, ctx.indent)}`;
      }
      if (valueStr === "" && !ctx.inFlow) {
        if (ws === "\n" && valueComment)
          ws = "\n\n";
      } else {
        ws += `
${ctx.indent}`;
      }
    } else if (!explicitKey && isCollection(value)) {
      const vs0 = valueStr[0];
      const nl0 = valueStr.indexOf("\n");
      const hasNewline = nl0 !== -1;
      const flow = ctx.inFlow ?? value.flow ?? value.items.length === 0;
      if (hasNewline || !flow) {
        let hasPropsLine = false;
        if (hasNewline && (vs0 === "&" || vs0 === "!")) {
          let sp0 = valueStr.indexOf(" ");
          if (vs0 === "&" && sp0 !== -1 && sp0 < nl0 && valueStr[sp0 + 1] === "!") {
            sp0 = valueStr.indexOf(" ", sp0 + 1);
          }
          if (sp0 === -1 || nl0 < sp0)
            hasPropsLine = true;
        }
        if (!hasPropsLine)
          ws = `
${ctx.indent}`;
      }
    } else if (valueStr === "" || valueStr[0] === "\n") {
      ws = "";
    }
    str += ws + valueStr;
    if (ctx.inFlow) {
      if (valueCommentDone && onComment)
        onComment();
    } else if (valueComment && !valueCommentDone) {
      str += lineComment(str, ctx.indent, commentString(valueComment));
    } else if (chompKeep && onChompKeep) {
      onChompKeep();
    }
    return str;
  }

  // redprompt/node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/browser/dist/log.js
  function warn(logLevel, warning) {
    if (logLevel === "debug" || logLevel === "warn") {
      console.warn(warning);
    }
  }

  // redprompt/node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/browser/dist/schema/yaml-1.1/merge.js
  var MERGE_KEY = "<<";
  var merge = {
    identify: (value) => value === MERGE_KEY || typeof value === "symbol" && value.description === MERGE_KEY,
    default: "key",
    tag: "tag:yaml.org,2002:merge",
    test: /^<<$/,
    resolve: () => Object.assign(new Scalar(Symbol(MERGE_KEY)), {
      addToJSMap: addMergeToJSMap
    }),
    stringify: () => MERGE_KEY
  };
  var isMergeKey = (ctx, key) => (merge.identify(key) || isScalar(key) && (!key.type || key.type === Scalar.PLAIN) && merge.identify(key.value)) && ctx?.doc.schema.tags.some((tag) => tag.tag === merge.tag && tag.default);
  function addMergeToJSMap(ctx, map2, value) {
    const source = resolveAliasValue(ctx, value);
    if (isSeq(source))
      for (const it of source.items)
        mergeValue(ctx, map2, it);
    else if (Array.isArray(source))
      for (const it of source)
        mergeValue(ctx, map2, it);
    else
      mergeValue(ctx, map2, source);
  }
  function mergeValue(ctx, map2, value) {
    const source = resolveAliasValue(ctx, value);
    if (!isMap(source))
      throw new Error("Merge sources must be maps or map aliases");
    const srcMap = source.toJSON(null, ctx, Map);
    for (const [key, value2] of srcMap) {
      if (map2 instanceof Map) {
        if (!map2.has(key))
          map2.set(key, value2);
      } else if (map2 instanceof Set) {
        map2.add(key);
      } else if (!Object.prototype.hasOwnProperty.call(map2, key)) {
        Object.defineProperty(map2, key, {
          value: value2,
          writable: true,
          enumerable: true,
          configurable: true
        });
      }
    }
    return map2;
  }
  function resolveAliasValue(ctx, value) {
    return ctx && isAlias(value) ? value.resolve(ctx.doc, ctx) : value;
  }

  // redprompt/node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/browser/dist/nodes/addPairToJSMap.js
  function addPairToJSMap(ctx, map2, { key, value }) {
    if (isNode(key) && key.addToJSMap)
      key.addToJSMap(ctx, map2, value);
    else if (isMergeKey(ctx, key))
      addMergeToJSMap(ctx, map2, value);
    else {
      const jsKey = toJS(key, "", ctx);
      if (map2 instanceof Map) {
        map2.set(jsKey, toJS(value, jsKey, ctx));
      } else if (map2 instanceof Set) {
        map2.add(jsKey);
      } else {
        const stringKey = stringifyKey(key, jsKey, ctx);
        const jsValue = toJS(value, stringKey, ctx);
        if (stringKey in map2)
          Object.defineProperty(map2, stringKey, {
            value: jsValue,
            writable: true,
            enumerable: true,
            configurable: true
          });
        else
          map2[stringKey] = jsValue;
      }
    }
    return map2;
  }
  function stringifyKey(key, jsKey, ctx) {
    if (jsKey === null)
      return "";
    if (typeof jsKey !== "object")
      return String(jsKey);
    if (isNode(key) && ctx?.doc) {
      const strCtx = createStringifyContext(ctx.doc, {});
      strCtx.anchors = /* @__PURE__ */ new Set();
      for (const node of ctx.anchors.keys())
        strCtx.anchors.add(node.anchor);
      strCtx.inFlow = true;
      strCtx.inStringifyKey = true;
      const strKey = key.toString(strCtx);
      if (!ctx.mapKeyWarned) {
        let jsonStr = JSON.stringify(strKey);
        if (jsonStr.length > 40)
          jsonStr = jsonStr.substring(0, 36) + '..."';
        warn(ctx.doc.options.logLevel, `Keys with collection values will be stringified due to JS Object restrictions: ${jsonStr}. Set mapAsMap: true to use object keys.`);
        ctx.mapKeyWarned = true;
      }
      return strKey;
    }
    return JSON.stringify(jsKey);
  }

  // redprompt/node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/browser/dist/nodes/Pair.js
  function createPair(key, value, ctx) {
    const k = createNode(key, void 0, ctx);
    const v = createNode(value, void 0, ctx);
    return new Pair(k, v);
  }
  var Pair = class _Pair {
    constructor(key, value = null) {
      Object.defineProperty(this, NODE_TYPE, { value: PAIR });
      this.key = key;
      this.value = value;
    }
    clone(schema4) {
      let { key, value } = this;
      if (isNode(key))
        key = key.clone(schema4);
      if (isNode(value))
        value = value.clone(schema4);
      return new _Pair(key, value);
    }
    toJSON(_, ctx) {
      const pair = ctx?.mapAsMap ? /* @__PURE__ */ new Map() : {};
      return addPairToJSMap(ctx, pair, this);
    }
    toString(ctx, onComment, onChompKeep) {
      return ctx?.doc ? stringifyPair(this, ctx, onComment, onChompKeep) : JSON.stringify(this);
    }
  };

  // redprompt/node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/browser/dist/stringify/stringifyCollection.js
  function stringifyCollection(collection, ctx, options) {
    const flow = ctx.inFlow ?? collection.flow;
    const stringify4 = flow ? stringifyFlowCollection : stringifyBlockCollection;
    return stringify4(collection, ctx, options);
  }
  function stringifyBlockCollection({ comment, items }, ctx, { blockItemPrefix, flowChars, itemIndent, onChompKeep, onComment }) {
    const { indent, options: { commentString } } = ctx;
    const itemCtx = Object.assign({}, ctx, { indent: itemIndent, type: null });
    let chompKeep = false;
    const lines = [];
    for (let i = 0; i < items.length; ++i) {
      const item = items[i];
      let comment2 = null;
      if (isNode(item)) {
        if (!chompKeep && item.spaceBefore)
          lines.push("");
        addCommentBefore(ctx, lines, item.commentBefore, chompKeep);
        if (item.comment)
          comment2 = item.comment;
      } else if (isPair(item)) {
        const ik = isNode(item.key) ? item.key : null;
        if (ik) {
          if (!chompKeep && ik.spaceBefore)
            lines.push("");
          addCommentBefore(ctx, lines, ik.commentBefore, chompKeep);
        }
      }
      chompKeep = false;
      let str2 = stringify(item, itemCtx, () => comment2 = null, () => chompKeep = true);
      if (comment2)
        str2 += lineComment(str2, itemIndent, commentString(comment2));
      if (chompKeep && comment2)
        chompKeep = false;
      lines.push(blockItemPrefix + str2);
    }
    let str;
    if (lines.length === 0) {
      str = flowChars.start + flowChars.end;
    } else {
      str = lines[0];
      for (let i = 1; i < lines.length; ++i) {
        const line = lines[i];
        str += line ? `
${indent}${line}` : "\n";
      }
    }
    if (comment) {
      str += "\n" + indentComment(commentString(comment), indent);
      if (onComment)
        onComment();
    } else if (chompKeep && onChompKeep)
      onChompKeep();
    return str;
  }
  function stringifyFlowCollection({ items }, ctx, { flowChars, itemIndent }) {
    const { indent, indentStep, flowCollectionPadding: fcPadding, options: { commentString } } = ctx;
    itemIndent += indentStep;
    const itemCtx = Object.assign({}, ctx, {
      indent: itemIndent,
      inFlow: true,
      type: null
    });
    let reqNewline = false;
    let linesAtValue = 0;
    const lines = [];
    for (let i = 0; i < items.length; ++i) {
      const item = items[i];
      let comment = null;
      if (isNode(item)) {
        if (item.spaceBefore)
          lines.push("");
        addCommentBefore(ctx, lines, item.commentBefore, false);
        if (item.comment)
          comment = item.comment;
      } else if (isPair(item)) {
        const ik = isNode(item.key) ? item.key : null;
        if (ik) {
          if (ik.spaceBefore)
            lines.push("");
          addCommentBefore(ctx, lines, ik.commentBefore, false);
          if (ik.comment)
            reqNewline = true;
        }
        const iv = isNode(item.value) ? item.value : null;
        if (iv) {
          if (iv.comment)
            comment = iv.comment;
          if (iv.commentBefore)
            reqNewline = true;
        } else if (item.value == null && ik?.comment) {
          comment = ik.comment;
        }
      }
      if (comment)
        reqNewline = true;
      let str = stringify(item, itemCtx, () => comment = null);
      reqNewline || (reqNewline = lines.length > linesAtValue || str.includes("\n"));
      if (i < items.length - 1) {
        str += ",";
      } else if (ctx.options.trailingComma) {
        if (ctx.options.lineWidth > 0) {
          reqNewline || (reqNewline = lines.reduce((sum, line) => sum + line.length + 2, 2) + (str.length + 2) > ctx.options.lineWidth);
        }
        if (reqNewline) {
          str += ",";
        }
      }
      if (comment)
        str += lineComment(str, itemIndent, commentString(comment));
      lines.push(str);
      linesAtValue = lines.length;
    }
    const { start: start2, end } = flowChars;
    if (lines.length === 0) {
      return start2 + end;
    } else {
      if (!reqNewline) {
        const len = lines.reduce((sum, line) => sum + line.length + 2, 2);
        reqNewline = ctx.options.lineWidth > 0 && len > ctx.options.lineWidth;
      }
      if (reqNewline) {
        let str = start2;
        for (const line of lines)
          str += line ? `
${indentStep}${indent}${line}` : "\n";
        return `${str}
${indent}${end}`;
      } else {
        return `${start2}${fcPadding}${lines.join(" ")}${fcPadding}${end}`;
      }
    }
  }
  function addCommentBefore({ indent, options: { commentString } }, lines, comment, chompKeep) {
    if (comment && chompKeep)
      comment = comment.replace(/^\n+/, "");
    if (comment) {
      const ic = indentComment(commentString(comment), indent);
      lines.push(ic.trimStart());
    }
  }

  // redprompt/node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/browser/dist/nodes/YAMLMap.js
  function findPair(items, key) {
    const k = isScalar(key) ? key.value : key;
    for (const it of items) {
      if (isPair(it)) {
        if (it.key === key || it.key === k)
          return it;
        if (isScalar(it.key) && it.key.value === k)
          return it;
      }
    }
    return void 0;
  }
  var YAMLMap = class extends Collection {
    static get tagName() {
      return "tag:yaml.org,2002:map";
    }
    constructor(schema4) {
      super(MAP, schema4);
      this.items = [];
    }
    /**
     * A generic collection parsing method that can be extended
     * to other node classes that inherit from YAMLMap
     */
    static from(schema4, obj, ctx) {
      const { keepUndefined, replacer } = ctx;
      const map2 = new this(schema4);
      const add = (key, value) => {
        if (typeof replacer === "function")
          value = replacer.call(obj, key, value);
        else if (Array.isArray(replacer) && !replacer.includes(key))
          return;
        if (value !== void 0 || keepUndefined)
          map2.items.push(createPair(key, value, ctx));
      };
      if (obj instanceof Map) {
        for (const [key, value] of obj)
          add(key, value);
      } else if (obj && typeof obj === "object") {
        for (const key of Object.keys(obj))
          add(key, obj[key]);
      }
      if (typeof schema4.sortMapEntries === "function") {
        map2.items.sort(schema4.sortMapEntries);
      }
      return map2;
    }
    /**
     * Adds a value to the collection.
     *
     * @param overwrite - If not set `true`, using a key that is already in the
     *   collection will throw. Otherwise, overwrites the previous value.
     */
    add(pair, overwrite) {
      let _pair;
      if (isPair(pair))
        _pair = pair;
      else if (!pair || typeof pair !== "object" || !("key" in pair)) {
        _pair = new Pair(pair, pair?.value);
      } else
        _pair = new Pair(pair.key, pair.value);
      const prev = findPair(this.items, _pair.key);
      const sortEntries = this.schema?.sortMapEntries;
      if (prev) {
        if (!overwrite)
          throw new Error(`Key ${_pair.key} already set`);
        if (isScalar(prev.value) && isScalarValue(_pair.value))
          prev.value.value = _pair.value;
        else
          prev.value = _pair.value;
      } else if (sortEntries) {
        const i = this.items.findIndex((item) => sortEntries(_pair, item) < 0);
        if (i === -1)
          this.items.push(_pair);
        else
          this.items.splice(i, 0, _pair);
      } else {
        this.items.push(_pair);
      }
    }
    delete(key) {
      const it = findPair(this.items, key);
      if (!it)
        return false;
      const del = this.items.splice(this.items.indexOf(it), 1);
      return del.length > 0;
    }
    get(key, keepScalar) {
      const it = findPair(this.items, key);
      const node = it?.value;
      return (!keepScalar && isScalar(node) ? node.value : node) ?? void 0;
    }
    has(key) {
      return !!findPair(this.items, key);
    }
    set(key, value) {
      this.add(new Pair(key, value), true);
    }
    /**
     * @param ctx - Conversion context, originally set in Document#toJS()
     * @param {Class} Type - If set, forces the returned collection type
     * @returns Instance of Type, Map, or Object
     */
    toJSON(_, ctx, Type) {
      const map2 = Type ? new Type() : ctx?.mapAsMap ? /* @__PURE__ */ new Map() : {};
      if (ctx?.onCreate)
        ctx.onCreate(map2);
      for (const item of this.items)
        addPairToJSMap(ctx, map2, item);
      return map2;
    }
    toString(ctx, onComment, onChompKeep) {
      if (!ctx)
        return JSON.stringify(this);
      for (const item of this.items) {
        if (!isPair(item))
          throw new Error(`Map items must all be pairs; found ${JSON.stringify(item)} instead`);
      }
      if (!ctx.allNullValues && this.hasAllNullValues(false))
        ctx = Object.assign({}, ctx, { allNullValues: true });
      return stringifyCollection(this, ctx, {
        blockItemPrefix: "",
        flowChars: { start: "{", end: "}" },
        itemIndent: ctx.indent || "",
        onChompKeep,
        onComment
      });
    }
  };

  // redprompt/node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/browser/dist/schema/common/map.js
  var map = {
    collection: "map",
    default: true,
    nodeClass: YAMLMap,
    tag: "tag:yaml.org,2002:map",
    resolve(map2, onError) {
      if (!isMap(map2))
        onError("Expected a mapping for this tag");
      return map2;
    },
    createNode: (schema4, obj, ctx) => YAMLMap.from(schema4, obj, ctx)
  };

  // redprompt/node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/browser/dist/nodes/YAMLSeq.js
  var YAMLSeq = class extends Collection {
    static get tagName() {
      return "tag:yaml.org,2002:seq";
    }
    constructor(schema4) {
      super(SEQ, schema4);
      this.items = [];
    }
    add(value) {
      this.items.push(value);
    }
    /**
     * Removes a value from the collection.
     *
     * `key` must contain a representation of an integer for this to succeed.
     * It may be wrapped in a `Scalar`.
     *
     * @returns `true` if the item was found and removed.
     */
    delete(key) {
      const idx = asItemIndex(key);
      if (typeof idx !== "number")
        return false;
      const del = this.items.splice(idx, 1);
      return del.length > 0;
    }
    get(key, keepScalar) {
      const idx = asItemIndex(key);
      if (typeof idx !== "number")
        return void 0;
      const it = this.items[idx];
      return !keepScalar && isScalar(it) ? it.value : it;
    }
    /**
     * Checks if the collection includes a value with the key `key`.
     *
     * `key` must contain a representation of an integer for this to succeed.
     * It may be wrapped in a `Scalar`.
     */
    has(key) {
      const idx = asItemIndex(key);
      return typeof idx === "number" && idx < this.items.length;
    }
    /**
     * Sets a value in this collection. For `!!set`, `value` needs to be a
     * boolean to add/remove the item from the set.
     *
     * If `key` does not contain a representation of an integer, this will throw.
     * It may be wrapped in a `Scalar`.
     */
    set(key, value) {
      const idx = asItemIndex(key);
      if (typeof idx !== "number")
        throw new Error(`Expected a valid index, not ${key}.`);
      const prev = this.items[idx];
      if (isScalar(prev) && isScalarValue(value))
        prev.value = value;
      else
        this.items[idx] = value;
    }
    toJSON(_, ctx) {
      const seq2 = [];
      if (ctx?.onCreate)
        ctx.onCreate(seq2);
      let i = 0;
      for (const item of this.items)
        seq2.push(toJS(item, String(i++), ctx));
      return seq2;
    }
    toString(ctx, onComment, onChompKeep) {
      if (!ctx)
        return JSON.stringify(this);
      return stringifyCollection(this, ctx, {
        blockItemPrefix: "- ",
        flowChars: { start: "[", end: "]" },
        itemIndent: (ctx.indent || "") + "  ",
        onChompKeep,
        onComment
      });
    }
    static from(schema4, obj, ctx) {
      const { replacer } = ctx;
      const seq2 = new this(schema4);
      if (obj && Symbol.iterator in Object(obj)) {
        let i = 0;
        for (let it of obj) {
          if (typeof replacer === "function") {
            const key = obj instanceof Set ? it : String(i++);
            it = replacer.call(obj, key, it);
          }
          seq2.items.push(createNode(it, void 0, ctx));
        }
      }
      return seq2;
    }
  };
  function asItemIndex(key) {
    let idx = isScalar(key) ? key.value : key;
    if (idx && typeof idx === "string")
      idx = Number(idx);
    return typeof idx === "number" && Number.isInteger(idx) && idx >= 0 ? idx : null;
  }

  // redprompt/node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/browser/dist/schema/common/seq.js
  var seq = {
    collection: "seq",
    default: true,
    nodeClass: YAMLSeq,
    tag: "tag:yaml.org,2002:seq",
    resolve(seq2, onError) {
      if (!isSeq(seq2))
        onError("Expected a sequence for this tag");
      return seq2;
    },
    createNode: (schema4, obj, ctx) => YAMLSeq.from(schema4, obj, ctx)
  };

  // redprompt/node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/browser/dist/schema/json/schema.js
  function intIdentify(value) {
    return typeof value === "bigint" || Number.isInteger(value);
  }
  var stringifyJSON = ({ value }) => JSON.stringify(value);
  var jsonScalars = [
    {
      identify: (value) => typeof value === "string",
      default: true,
      tag: "tag:yaml.org,2002:str",
      resolve: (str) => str,
      stringify: stringifyJSON
    },
    {
      identify: (value) => value == null,
      createNode: () => new Scalar(null),
      default: true,
      tag: "tag:yaml.org,2002:null",
      test: /^null$/,
      resolve: () => null,
      stringify: stringifyJSON
    },
    {
      identify: (value) => typeof value === "boolean",
      default: true,
      tag: "tag:yaml.org,2002:bool",
      test: /^true$|^false$/,
      resolve: (str) => str === "true",
      stringify: stringifyJSON
    },
    {
      identify: intIdentify,
      default: true,
      tag: "tag:yaml.org,2002:int",
      test: /^-?(?:0|[1-9][0-9]*)$/,
      resolve: (str, _onError, { intAsBigInt }) => intAsBigInt ? BigInt(str) : parseInt(str, 10),
      stringify: ({ value }) => intIdentify(value) ? value.toString() : JSON.stringify(value)
    },
    {
      identify: (value) => typeof value === "number",
      default: true,
      tag: "tag:yaml.org,2002:float",
      test: /^-?(?:0|[1-9][0-9]*)(?:\.[0-9]*)?(?:[eE][-+]?[0-9]+)?$/,
      resolve: (str) => parseFloat(str),
      stringify: stringifyJSON
    }
  ];
  var jsonError = {
    default: true,
    tag: "",
    test: /^/,
    resolve(str, onError) {
      onError(`Unresolved plain scalar ${JSON.stringify(str)}`);
      return str;
    }
  };
  var schema = [map, seq].concat(jsonScalars, jsonError);

  // redprompt/node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/browser/dist/schema/yaml-1.1/pairs.js
  function createPairs(schema4, iterable, ctx) {
    const { replacer } = ctx;
    const pairs2 = new YAMLSeq(schema4);
    pairs2.tag = "tag:yaml.org,2002:pairs";
    let i = 0;
    if (iterable && Symbol.iterator in Object(iterable))
      for (let it of iterable) {
        if (typeof replacer === "function")
          it = replacer.call(iterable, String(i++), it);
        let key, value;
        if (Array.isArray(it)) {
          if (it.length === 2) {
            key = it[0];
            value = it[1];
          } else
            throw new TypeError(`Expected [key, value] tuple: ${it}`);
        } else if (it && it instanceof Object) {
          const keys = Object.keys(it);
          if (keys.length === 1) {
            key = keys[0];
            value = it[key];
          } else {
            throw new TypeError(`Expected tuple with one key, not ${keys.length} keys`);
          }
        } else {
          key = it;
        }
        pairs2.items.push(createPair(key, value, ctx));
      }
    return pairs2;
  }

  // redprompt/node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/browser/dist/schema/yaml-1.1/omap.js
  var YAMLOMap = class _YAMLOMap extends YAMLSeq {
    constructor() {
      super();
      this.add = YAMLMap.prototype.add.bind(this);
      this.delete = YAMLMap.prototype.delete.bind(this);
      this.get = YAMLMap.prototype.get.bind(this);
      this.has = YAMLMap.prototype.has.bind(this);
      this.set = YAMLMap.prototype.set.bind(this);
      this.tag = _YAMLOMap.tag;
    }
    /**
     * If `ctx` is given, the return type is actually `Map<unknown, unknown>`,
     * but TypeScript won't allow widening the signature of a child method.
     */
    toJSON(_, ctx) {
      if (!ctx)
        return super.toJSON(_);
      const map2 = /* @__PURE__ */ new Map();
      if (ctx?.onCreate)
        ctx.onCreate(map2);
      for (const pair of this.items) {
        let key, value;
        if (isPair(pair)) {
          key = toJS(pair.key, "", ctx);
          value = toJS(pair.value, key, ctx);
        } else {
          key = toJS(pair, "", ctx);
        }
        if (map2.has(key))
          throw new Error("Ordered maps must not include duplicate keys");
        map2.set(key, value);
      }
      return map2;
    }
    static from(schema4, iterable, ctx) {
      const pairs2 = createPairs(schema4, iterable, ctx);
      const omap2 = new this();
      omap2.items = pairs2.items;
      return omap2;
    }
  };
  YAMLOMap.tag = "tag:yaml.org,2002:omap";

  // redprompt/node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/browser/dist/schema/yaml-1.1/set.js
  var YAMLSet = class _YAMLSet extends YAMLMap {
    constructor(schema4) {
      super(schema4);
      this.tag = _YAMLSet.tag;
    }
    add(key) {
      let pair;
      if (isPair(key))
        pair = key;
      else if (key && typeof key === "object" && "key" in key && "value" in key && key.value === null)
        pair = new Pair(key.key, null);
      else
        pair = new Pair(key, null);
      const prev = findPair(this.items, pair.key);
      if (!prev)
        this.items.push(pair);
    }
    /**
     * If `keepPair` is `true`, returns the Pair matching `key`.
     * Otherwise, returns the value of that Pair's key.
     */
    get(key, keepPair) {
      const pair = findPair(this.items, key);
      return !keepPair && isPair(pair) ? isScalar(pair.key) ? pair.key.value : pair.key : pair;
    }
    set(key, value) {
      if (typeof value !== "boolean")
        throw new Error(`Expected boolean value for set(key, value) in a YAML set, not ${typeof value}`);
      const prev = findPair(this.items, key);
      if (prev && !value) {
        this.items.splice(this.items.indexOf(prev), 1);
      } else if (!prev && value) {
        this.items.push(new Pair(key));
      }
    }
    toJSON(_, ctx) {
      return super.toJSON(_, ctx, Set);
    }
    toString(ctx, onComment, onChompKeep) {
      if (!ctx)
        return JSON.stringify(this);
      if (this.hasAllNullValues(true))
        return super.toString(Object.assign({}, ctx, { allNullValues: true }), onComment, onChompKeep);
      else
        throw new Error("Set items must all have null values");
    }
    static from(schema4, iterable, ctx) {
      const { replacer } = ctx;
      const set2 = new this(schema4);
      if (iterable && Symbol.iterator in Object(iterable))
        for (let value of iterable) {
          if (typeof replacer === "function")
            value = replacer.call(iterable, value, value);
          set2.items.push(createPair(value, null, ctx));
        }
      return set2;
    }
  };
  YAMLSet.tag = "tag:yaml.org,2002:set";

  // redprompt/node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/browser/dist/schema/yaml-1.1/timestamp.js
  function parseSexagesimal(str, asBigInt) {
    const sign = str[0];
    const parts = sign === "-" || sign === "+" ? str.substring(1) : str;
    const num = (n) => asBigInt ? BigInt(n) : Number(n);
    const res = parts.replace(/_/g, "").split(":").reduce((res2, p) => res2 * num(60) + num(p), num(0));
    return sign === "-" ? num(-1) * res : res;
  }
  var timestamp = {
    identify: (value) => value instanceof Date,
    default: true,
    tag: "tag:yaml.org,2002:timestamp",
    // If the time zone is omitted, the timestamp is assumed to be specified in UTC. The time part
    // may be omitted altogether, resulting in a date format. In such a case, the time part is
    // assumed to be 00:00:00Z (start of day, UTC).
    test: RegExp("^([0-9]{4})-([0-9]{1,2})-([0-9]{1,2})(?:(?:t|T|[ \\t]+)([0-9]{1,2}):([0-9]{1,2}):([0-9]{1,2}(\\.[0-9]+)?)(?:[ \\t]*(Z|[-+][012]?[0-9](?::[0-9]{2})?))?)?$"),
    resolve(str) {
      const match = str.match(timestamp.test);
      if (!match)
        throw new Error("!!timestamp expects a date, starting with yyyy-mm-dd");
      const [, year, month, day, hour, minute, second] = match.map(Number);
      const millisec = match[7] ? Number((match[7] + "00").substr(1, 3)) : 0;
      let date = Date.UTC(year, month - 1, day, hour || 0, minute || 0, second || 0, millisec);
      const tz = match[8];
      if (tz && tz !== "Z") {
        let d = parseSexagesimal(tz, false);
        if (Math.abs(d) < 30)
          d *= 60;
        date -= 6e4 * d;
      }
      return new Date(date);
    },
    stringify: ({ value }) => value?.toISOString().replace(/(T00:00:00)?\.000Z$/, "") ?? ""
  };

  // redprompt/node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/browser/dist/parse/cst-visit.js
  var BREAK2 = Symbol("break visit");
  var SKIP2 = Symbol("skip children");
  var REMOVE2 = Symbol("remove item");
  function visit2(cst, visitor) {
    if ("type" in cst && cst.type === "document")
      cst = { start: cst.start, value: cst.value };
    _visit(Object.freeze([]), cst, visitor);
  }
  visit2.BREAK = BREAK2;
  visit2.SKIP = SKIP2;
  visit2.REMOVE = REMOVE2;
  visit2.itemAtPath = (cst, path) => {
    let item = cst;
    for (const [field, index] of path) {
      const tok = item?.[field];
      if (tok && "items" in tok) {
        item = tok.items[index];
      } else
        return void 0;
    }
    return item;
  };
  visit2.parentCollection = (cst, path) => {
    const parent = visit2.itemAtPath(cst, path.slice(0, -1));
    const field = path[path.length - 1][0];
    const coll = parent?.[field];
    if (coll && "items" in coll)
      return coll;
    throw new Error("Parent collection not found");
  };
  function _visit(path, item, visitor) {
    let ctrl = visitor(item, path);
    if (typeof ctrl === "symbol")
      return ctrl;
    for (const field of ["key", "value"]) {
      const token = item[field];
      if (token && "items" in token) {
        for (let i = 0; i < token.items.length; ++i) {
          const ci = _visit(Object.freeze(path.concat([[field, i]])), token.items[i], visitor);
          if (typeof ci === "number")
            i = ci - 1;
          else if (ci === BREAK2)
            return BREAK2;
          else if (ci === REMOVE2) {
            token.items.splice(i, 1);
            i -= 1;
          }
        }
        if (typeof ctrl === "function" && field === "key")
          ctrl = ctrl(item, path);
      }
    }
    return typeof ctrl === "function" ? ctrl(item, path) : ctrl;
  }

  // redprompt/node_modules/.pnpm/yaml@2.9.1/node_modules/yaml/browser/dist/parse/lexer.js
  var hexDigits = new Set("0123456789ABCDEFabcdef");
  var tagChars = new Set("0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-#;/?:@&=+$_.!~*'()");
  var flowIndicatorChars = new Set(",[]{}");
  var invalidAnchorChars = new Set(" ,[]{}\n\r	");

  // redprompt/packages/contracts/dist/validator.js
  var import_meta = {};
  var Ajv = import_ajv.default.default ?? import_ajv.default;
  var addFormats = import_ajv_formats.default.default ?? import_ajv_formats.default;
  var __dirname = path_default.dirname(fileURLToPath(import_meta.url));
  var SCHEMAS_DIR = path_default.resolve(__dirname, "../schemas/v1");
  function loadJsonSchema(filename) {
    const fullPath = path_default.join(SCHEMAS_DIR, filename);
    return JSON.parse(fs_default.readFileSync(fullPath, "utf8"));
  }
  function formatErrors(errors) {
    if (!errors || errors.length === 0)
      return [];
    return errors.map((err) => {
      const loc = err.instancePath ? err.instancePath : "/";
      const msg = err.message ?? "validation error";
      return `${loc}: ${msg}`;
    });
  }
  function createAjv() {
    const ajv = new Ajv({
      allErrors: true,
      strict: false,
      useDefaults: true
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
  var ajvInstance = createAjv();
  function runValidator(validateFn, input) {
    const valid = Boolean(validateFn(input));
    if (!valid) {
      return { valid: false, errors: formatErrors(validateFn.errors) };
    }
    return { valid: true, data: input, errors: [] };
  }
  var validateLabFn = ajvInstance.getSchema("https://redprompt.local/schemas/v1/lab.schema.json");
  var validateEffectFn = ajvInstance.getSchema("https://redprompt.local/schemas/v1/effects.schema.json");
  var validateLabEventFn = ajvInstance.getSchema("https://redprompt.local/schemas/v1/events.schema.json#/definitions/LabEvent");
  var validateBridgeInboundFn = ajvInstance.getSchema("https://redprompt.local/schemas/v1/events.schema.json#/definitions/BridgeInboundMessage");
  var validateCoreOutboundFn = ajvInstance.getSchema("https://redprompt.local/schemas/v1/events.schema.json#/definitions/CoreOutboundMessage");
  var validateZonesFn = ajvInstance.getSchema("https://redprompt.local/schemas/v1/zones.schema.json");
  function validateBridgeInbound(input) {
    return runValidator(validateBridgeInboundFn, input);
  }
  function validateCoreOutbound(input) {
    return runValidator(validateCoreOutboundFn, input);
  }

  // redprompt/packages/bridge/dist/bridge.js
  var GameBridge = class {
    constructor(opts) {
      __publicField(this, "opts");
      __publicField(this, "officialMoney", 0);
      __publicField(this, "telemetryTimer", null);
      __publicField(this, "reconcileTimer", null);
      this.opts = opts;
    }
    getOfficialMoney() {
      return this.officialMoney;
    }
    readPosition() {
      if (!this.opts.memory.isReady())
        return null;
      const pedPtr = this.opts.memory.readI32(this.opts.addresses.pedPtrAddr);
      if (pedPtr <= 0)
        return null;
      return {
        x: this.opts.memory.readF32(pedPtr + this.opts.addresses.posOffsets.x),
        y: this.opts.memory.readF32(pedPtr + this.opts.addresses.posOffsets.y),
        z: this.opts.memory.readF32(pedPtr + this.opts.addresses.posOffsets.z)
      };
    }
    sendPositionTelemetry() {
      const pos = this.readPosition();
      if (!pos)
        return false;
      const msg = {
        type: "telemetry.position",
        x: pos.x,
        y: pos.y,
        z: pos.z,
        timestamp: Date.now()
      };
      if (!validateBridgeInbound(msg).valid)
        return false;
      this.opts.transport.send(msg);
      return true;
    }
    /**
     * One-way reconciliation (DB -> RAM): if RAM money diverges from Core's authoritative
     * officialMoney, overwrite RAM with officialMoney.
     */
    reconcileMoney() {
      if (!this.opts.memory.isReady())
        return false;
      const currentRam = this.opts.memory.readI32(this.opts.addresses.moneyAddr);
      if (currentRam !== this.officialMoney) {
        this.opts.memory.writeI32(this.opts.addresses.moneyAddr, this.officialMoney);
        return true;
      }
      return false;
    }
    async handleServerMessage(raw) {
      const check = validateCoreOutbound(raw);
      if (!check.valid || !check.data)
        return;
      const msg = check.data;
      if (msg.type === "state") {
        this.officialMoney = msg.payload.money;
        this.reconcileMoney();
        return;
      }
      if (msg.type === "notify") {
        this.opts.hooks?.onNotify?.(msg.message, msg.level ?? "info");
        return;
      }
      if (msg.type === "effect") {
        try {
          await applyEffect(msg.payload, {
            memory: this.opts.memory,
            cheats: this.opts.cheats,
            addresses: this.opts.addresses,
            hooks: {
              ...this.opts.hooks,
              onMoneyUpdated: (m) => {
                this.officialMoney = m;
                this.opts.hooks?.onMoneyUpdated?.(m);
              }
            },
            getOfficialMoney: () => this.officialMoney
          });
          this.opts.transport.send({
            type: "effect.ack",
            effect_id: msg.effect_id,
            status: "applied",
            timestamp: Date.now()
          });
        } catch (err) {
          this.opts.transport.send({
            type: "effect.ack",
            effect_id: msg.effect_id,
            status: "failed",
            error: err instanceof Error ? err.message : String(err),
            timestamp: Date.now()
          });
        }
      }
    }
    startLoops(telemetryMs = 1e3, reconcileMs = 2e3) {
      this.stopLoops();
      this.telemetryTimer = setInterval(() => this.sendPositionTelemetry(), telemetryMs);
      this.reconcileTimer = setInterval(() => this.reconcileMoney(), reconcileMs);
    }
    stopLoops() {
      if (this.telemetryTimer)
        clearInterval(this.telemetryTimer);
      if (this.reconcileTimer)
        clearInterval(this.reconcileTimer);
      this.telemetryTimer = null;
      this.reconcileTimer = null;
    }
  };

  // redprompt/packages/overlay/dist/api-client.js
  var CoreApiClient = class {
    constructor(baseUrl, fetchFn = globalThis.fetch.bind(globalThis)) {
      __publicField(this, "baseUrl");
      __publicField(this, "fetchFn");
      this.baseUrl = baseUrl;
      this.fetchFn = fetchFn;
    }
    async request(path, init) {
      const res = await this.fetchFn(`${this.baseUrl}${path}`, {
        ...init,
        credentials: "include",
        headers: {
          "content-type": "application/json",
          ...init?.headers ?? {}
        }
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error ?? data.reason ?? `HTTP ${res.status}`);
      }
      return data;
    }
    async login(username, password) {
      return this.request("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ username, password })
      });
    }
    async register(username, email, password) {
      return this.request("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({ username, email, password })
      });
    }
    async logout() {
      await this.request("/api/auth/logout", { method: "POST", body: "{}" });
    }
    async me() {
      return this.request("/api/me");
    }
    async listLevels() {
      const res = await this.request("/api/levels");
      return res.levels;
    }
    async getBrief(labId) {
      const res = await this.request(`/api/levels/${encodeURIComponent(labId)}/brief`);
      return res.brief;
    }
    async startLab(labId) {
      return this.request(`/api/levels/${encodeURIComponent(labId)}/start`, {
        method: "POST",
        body: "{}"
      });
    }
    async submitKey(labId, keyId, flag) {
      return this.request("/api/keys/submit", {
        method: "POST",
        body: JSON.stringify({ lab_id: labId, key_id: keyId, flag })
      });
    }
    async revealHint(labId, hintNo) {
      return this.request(`/api/hints/${encodeURIComponent(labId)}/reveal`, {
        method: "POST",
        body: JSON.stringify({ hint_no: hintNo })
      });
    }
    async getInbox() {
      const res = await this.request("/api/inbox");
      return res.messages;
    }
    async markInboxRead(messageId) {
      await this.request(`/api/inbox/${encodeURIComponent(messageId)}/read`, { method: "POST", body: "{}" });
    }
  };

  // redprompt/packages/overlay/dist/laptop.js
  function esc(value) {
    return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function briefHtml(markdown) {
    return markdown.split(/\n{2,}/).map((block) => {
      let html = esc(block.trim()).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\n/g, "<br/>");
      const h = /^(#{1,3}) (.*)$/.exec(html);
      if (h)
        return `<h${h[1].length + 1}>${h[2]}</h${h[1].length + 1}>`;
      return `<p>${html}</p>`;
    }).join("");
  }
  var STATUS_LABEL = {
    locked: "LOCKED",
    unlocked: "OPEN",
    in_progress: "ACTIVE",
    completed: "CLEARED"
  };
  var CHAPTER_LABEL = {
    0: "PROLOGUE",
    1: "CH.1 \xB7 THE BEACH",
    2: "CH.2 \xB7 STARFISH",
    3: "CH.3 \xB7 THE MAINLAND",
    4: "CH.4 \xB7 CORE"
  };
  var SIGNAL_SENDERS = /* @__PURE__ */ new Set(["whistler"]);
  var RedPromptLaptopElement = class extends HTMLElement {
    constructor() {
      super(...arguments);
      __publicField(this, "openState", false);
      __publicField(this, "activeTab", "missions");
      __publicField(this, "playerState", null);
      __publicField(this, "levels", []);
      __publicField(this, "activeLab", null);
      __publicField(this, "activeLabId", null);
      __publicField(this, "briefText", null);
      /** Path shown in the Lab Browser address bar; the iframe navigates to it on the lab host. */
      __publicField(this, "browserPath", "/");
      /** True once the first (ticket) load happened; later navigations ride on the gateway cookie. */
      __publicField(this, "ticketUsed", false);
      /** Bumped on every address-bar Go, so pressing Go on the same path still reloads the page. */
      __publicField(this, "navSeq", 0);
      __publicField(this, "inbox", []);
      __publicField(this, "statusMessage", "Press P to open your laptop");
      __publicField(this, "api", null);
      __publicField(this, "labProtocol", "http");
      __publicField(this, "keydownHandler", null);
      /** True when the laptop was opened by walking up to a lab's real location in the city (D58),
       *  not by the player pressing P — renders fullscreen, no tab bar, framed as "you're inside their
       *  system now" rather than "you opened your laptop". */
      __publicField(this, "breach", false);
      __publicField(this, "breachInfoOpen", false);
      /** null = not yet checked, true = session live, false = show the boot/sign-in gate. */
      __publicField(this, "authed", null);
      __publicField(this, "authCheckPromise", null);
      __publicField(this, "authMode", "login");
      __publicField(this, "authBusy", false);
      __publicField(this, "authError", null);
      /** Guards the one-shot mark-read sweep when the Inbox tab opens. */
      __publicField(this, "inboxSweeping", false);
    }
    configure(opts) {
      this.api = opts.api;
      this.labProtocol = opts.labProtocol ?? "http";
      void this.checkAuth();
      this.render();
    }
    connectedCallback() {
      if (!this.shadowRoot) {
        this.attachShadow({ mode: "open" });
      }
      this.keydownHandler = (e) => {
        const target = e.composedPath()[0];
        if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA"))
          return;
        if (e.key === "p" || e.key === "P" || e.key === "b" || e.key === "B") {
          this.toggle();
        } else if (e.key === "Escape" && this.openState) {
          this.close();
        }
      };
      window.addEventListener("keydown", this.keydownHandler);
      for (const ev of ["keydown", "keypress", "keyup"]) {
        this.shadowRoot?.addEventListener(ev, (e) => {
          const target = e.composedPath()[0];
          if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) {
            if (e.key !== "Escape")
              e.stopPropagation();
          }
        });
      }
      this.render();
    }
    disconnectedCallback() {
      if (this.keydownHandler) {
        window.removeEventListener("keydown", this.keydownHandler);
        this.keydownHandler = null;
      }
    }
    /** True once Core has told us there is no session (null while still unknown). */
    isSignedOut() {
      return this.authed === false;
    }
    isOpen() {
      return this.openState;
    }
    open(tab) {
      this.openState = true;
      if (tab)
        this.activeTab = tab;
      this.render();
    }
    close() {
      this.openState = false;
      this.breach = false;
      this.breachInfoOpen = false;
      this.render();
    }
    toggle() {
      this.openState = !this.openState;
      this.render();
    }
    /** Opened by walking up to the lab's real location in the city (D58), not by pressing P.
     *  Renders fullscreen: shows bilingual Mission Briefing first, then the live target web app. */
    async breachLab(labId) {
      if (this.authed === false) {
        this.breach = false;
        this.breachInfoOpen = false;
        this.openState = true;
        this.statusMessage = "Sign in or register first to breach targets";
        this.render();
        return;
      }
      this.breach = true;
      this.breachInfoOpen = true;
      this.openState = true;
      this.activeTab = "browser";
      this.render();
      await this.launchLab(labId);
    }
    /** Opened by walking up to the physical Flag Drop-Off Station on the map. */
    async openDropOff(labId) {
      this.breach = false;
      this.breachInfoOpen = false;
      this.openState = true;
      this.activeTab = "keys";
      try {
        await this.refreshLevels();
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (/401|unauthor/i.test(msg))
          this.authed = false;
        this.statusMessage = this.authed === false ? "Sign in or register first to submit flags" : msg;
        this.render();
        return;
      }
      if (labId) {
        this.activeLabId = labId;
      } else if (!this.activeLabId) {
        const candidate = this.levels.find((l) => l.status === "in_progress") ?? this.levels.find((l) => l.status === "unlocked");
        if (candidate)
          this.activeLabId = candidate.id;
      }
      this.statusMessage = "Whistler Dead-Drop: Submit captured flag";
      this.render();
    }
    isBreaching() {
      return this.breach;
    }
    setPlayerState(state) {
      this.playerState = state;
      this.render();
    }
    setInbox(messages) {
      this.inbox = messages;
      this.render();
    }
    notify(message) {
      this.statusMessage = message;
      this.render();
    }
    /** Check for a live Core session. Drives the boot/sign-in gate without blocking the tab UI. */
    checkAuth() {
      if (!this.api)
        return Promise.resolve();
      this.authCheckPromise = (async () => {
        try {
          await this.api.me();
          this.authed = true;
          void this.refreshLevels();
          void this.refreshInbox();
        } catch {
          this.authed = false;
        }
        this.render();
      })();
      return this.authCheckPromise;
    }
    /** Wait for initial auth check to settle, then return true if signed out. */
    async waitSignedOut() {
      if (this.authCheckPromise)
        await this.authCheckPromise;
      return this.authed === false;
    }
    async submitAuth(username, email, password) {
      if (!this.api || this.authBusy)
        return;
      this.authBusy = true;
      this.authError = null;
      this.render();
      try {
        if (this.authMode === "register") {
          await this.api.register(username, email || `${username}@vice.local`, password);
        } else {
          await this.api.login(username, password);
        }
        this.authed = true;
        this.authBusy = false;
        this.activeTab = "inbox";
        await this.refreshLevels();
        await this.refreshInbox();
        this.statusMessage = "Session established. Welcome to Vice City.";
        this.render();
      } catch (err) {
        this.authBusy = false;
        this.authError = err instanceof Error ? err.message : "Authentication failed";
        this.render();
      }
    }
    async refreshInbox() {
      if (!this.api)
        return;
      try {
        this.inbox = await this.api.getInbox();
        this.render();
      } catch {
      }
    }
    unreadCount() {
      return this.inbox.filter((m) => m.read === false).length;
    }
    /** Mark every delivered message read once the player opens the Inbox (one sweep). */
    async sweepInboxRead() {
      if (!this.api || this.inboxSweeping)
        return;
      const unread = this.inbox.filter((m) => m.read === false);
      if (unread.length === 0)
        return;
      this.inboxSweeping = true;
      try {
        await Promise.all(unread.map((m) => this.api.markInboxRead(m.id).catch(() => {
        })));
        this.inbox = this.inbox.map((m) => m.read === false ? { ...m, read: true } : m);
        this.render();
      } finally {
        this.inboxSweeping = false;
      }
    }
    async refreshLevels() {
      if (!this.api)
        return;
      this.levels = await this.api.listLevels();
      this.render();
    }
    async launchLab(labId) {
      if (!this.api)
        return null;
      this.statusMessage = "Spinning up isolated target\u2026 (~10s)";
      this.render();
      let started;
      try {
        started = await this.api.startLab(labId);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Lab failed to start";
        if (/401|unauthor/i.test(msg)) {
          this.authed = false;
          this.breach = false;
          this.statusMessage = "Session missing or expired \u2014 please sign in";
        } else {
          this.statusMessage = msg;
        }
        this.render();
        return null;
      }
      this.activeLab = started;
      this.activeLabId = labId;
      this.browserPath = "/";
      this.ticketUsed = false;
      this.navSeq++;
      this.briefText = null;
      const level = this.levels.find((l) => l.id === labId);
      if (level?.has_brief !== false) {
        this.api.getBrief(labId).then((text) => {
          this.briefText = text;
          if (this.activeTab === "brief" || this.breach && this.breachInfoOpen)
            this.render();
        }, () => {
        });
      }
      this.activeTab = "browser";
      this.statusMessage = `Connected to ${started.host}`;
      this.render();
      return started;
    }
    async submitFlag(labId, keyId, flag) {
      if (!this.api)
        return false;
      try {
        const res = await this.api.submitKey(labId, keyId, flag);
        this.statusMessage = res.accepted ? `Key ${keyId} accepted (+${res.points ?? 0} XP)` : res.reason ?? "Rejected";
        await this.refreshLevels();
        return res.accepted;
      } catch (err) {
        this.statusMessage = err instanceof Error ? err.message : "Submit failed";
        this.render();
        return false;
      }
    }
    async revealHint(labId, hintNo) {
      if (!this.api)
        return null;
      try {
        const res = await this.api.revealHint(labId, hintNo);
        this.statusMessage = `Hint #${hintNo}: ${res.text}`;
        this.render();
        return res.text;
      } catch (err) {
        this.statusMessage = err instanceof Error ? err.message : "Hint unavailable";
        this.render();
        return null;
      }
    }
    getExternalLabUrl() {
      if (!this.activeLab)
        return null;
      const origin = `${this.labProtocol}://${this.activeLab.host}`;
      const path = this.browserPath.startsWith("/") ? this.browserPath : `/${this.browserPath}`;
      const sep = path.includes("?") ? "&" : "?";
      return `${origin}${path}${sep}rp_ticket=${encodeURIComponent(this.activeLab.access_ticket)}`;
    }
    getLabUrl() {
      if (!this.activeLab)
        return null;
      const origin = `${this.labProtocol}://${this.activeLab.host}`;
      const path = this.browserPath.startsWith("/") ? this.browserPath : `/${this.browserPath}`;
      if (this.ticketUsed)
        return `${origin}${path}`;
      const sep = path.includes("?") ? "&" : "?";
      return `${origin}${path}${sep}rp_ticket=${encodeURIComponent(this.activeLab.access_ticket)}`;
    }
    /** Navigates the lab iframe to a path typed in the address bar (e.g. /robots.txt). */
    navigateLab(path) {
      this.browserPath = path.trim() || "/";
      this.navSeq++;
      this.activeTab = "browser";
      this.render();
    }
    /** The current story chapter = the highest chapter the player has received mail from. */
    currentChapter() {
      return this.inbox.reduce((max, m) => Math.max(max, m.chapter ?? 0), 0);
    }
    render() {
      const root = this.shadowRoot;
      if (!root)
        return;
      const xp = this.playerState?.xp ?? 0;
      const rank = this.playerState?.rank ?? "Nobody";
      const money = this.playerState?.money ?? 0;
      const wanted = this.playerState?.wanted ?? 0;
      const labUrl = this.getLabUrl();
      const unread = this.unreadCount();
      const chapterLabel = CHAPTER_LABEL[this.currentChapter()] ?? "";
      const clearedCount = this.levels.filter((l) => l.status === "completed").length;
      const progressLabel = this.levels.length > 0 ? `${clearedCount}/${this.levels.length} NODES` : "";
      const html = `
      <style>
        :host {
          all: initial;
          --os-bg: #060a12;
          --os-panel: #0b121d;
          --os-panel-2: #101a28;
          --os-line: #1c2a3e;
          --os-teal: #35e0d0;      /* OceanBay official accent */
          --os-teal-dim: #1b6f6a;
          --os-amber: #ffb347;     /* the intrusion / the contact thread */
          --os-red: #ff5d6c;
          --os-ink: #dfe9f5;
          --os-muted: #7f93ad;
          font-family: "Segoe UI", system-ui, sans-serif;
          color: var(--os-ink);
        }
        .mono { font-family: "Consolas", "SF Mono", ui-monospace, monospace; }

        .hud-pill {
          position: fixed; top: 14px; right: 14px; z-index: 99990;
          background: rgba(6, 10, 18, 0.92); border: 1px solid var(--os-teal-dim);
          border-radius: 8px; padding: 9px 13px; font-size: 12px;
          display: flex; gap: 14px; align-items: center; letter-spacing: 0.3px;
          box-shadow: 0 0 0 1px rgba(53,224,208,0.08), 0 8px 24px rgba(0,0,0,0.5);
        }
        .hud-pill .brand { font-weight: 800; color: var(--os-teal); letter-spacing: 2px; font-size: 11px; display: inline-flex; align-items: center; gap: 6px; }
        .hud-pill .brand-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--os-teal); box-shadow: 0 0 8px var(--os-teal); animation: rp-blink 2s ease-in-out infinite; }
        @keyframes rp-blink { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
        .hud-pill .sep { width: 1px; height: 16px; background: var(--os-line); }
        .hud-pill .wanted { color: ${wanted > 0 ? "var(--os-red)" : "var(--os-muted)"}; }
        .hud-pill .badge { background: var(--os-amber); color: #1a1205; border-radius: 10px; padding: 0 7px; font-weight: 800; font-size: 11px; }

        .laptop {
          display: ${this.openState ? "flex" : "none"};
          flex-direction: column; position: fixed; inset: 0;
          z-index: 99995; background: var(--os-bg);
          border: none; border-radius: 0; overflow: hidden;
          box-shadow: inset 0 0 120px rgba(0,0,0,0.5);
          transition: opacity .25s ease;
        }
        .breach-info-card {
          display: flex; flex-direction: column; gap: 14px; max-width: 860px; margin: 0 auto;
          background: var(--os-panel); border: 1px solid var(--os-teal-dim); border-radius: 10px;
          padding: 20px 24px;
        }
        .breach-info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
        @media (max-width: 720px) { .breach-info-grid { grid-template-columns: 1fr; } }
        .breach-info-box {
          background: var(--os-panel-2); border: 1px solid var(--os-line); border-radius: 8px;
          padding: 13px 15px; font-size: 13px; line-height: 1.65;
        }
        .breach-info-box h4 { margin: 0 0 6px; color: var(--os-teal); font-size: 12px; letter-spacing: .08em; }
        .enter-target-btn {
          align-self: flex-start; padding: 11px 22px; font-size: 14px; font-weight: 700;
          background: rgba(53,224,208,0.16); border: 1px solid var(--os-teal); color: var(--os-teal);
          border-radius: 8px; cursor: pointer;
        }
        .enter-target-btn:hover { background: rgba(53,224,208,0.28); color: #fff; }
        /* Walked up to the lab's real location: full-viewport takeover, not "you opened your laptop". */
        .laptop.breach { inset: 0; border-radius: 0; border: none; z-index: 99998; }
        .breach-tag {
          display: flex; align-items: center; gap: 10px; flex: 1; justify-content: center;
          color: var(--os-amber); letter-spacing: .2em; font-size: 12px;
        }
        .breach-tag b { color: var(--os-teal); }
        .disconnect-btn {
          background: rgba(255,80,80,0.12); border: 1px solid #ff5050; color: #ff8080;
          padding: 6px 14px; border-radius: 4px; cursor: pointer; font: inherit; letter-spacing: .08em;
          transition: background .15s, color .15s;
        }
        .disconnect-btn:hover { background: rgba(255,80,80,0.24); color: #fff; }
        /* CRT scanline wash \u2014 the city's system seen through a tapped terminal. */
        .laptop::after {
          content: ""; position: absolute; inset: 0; pointer-events: none; z-index: 5;
          background: repeating-linear-gradient(0deg, rgba(0,0,0,0.12) 0, rgba(0,0,0,0.12) 1px, transparent 2px, transparent 3px);
          mix-blend-mode: overlay; opacity: 0.35;
        }
        .topbar {
          display: flex; justify-content: space-between; align-items: center;
          padding: 9px 16px; background: linear-gradient(180deg, #0e1826, #0a1018);
          border-bottom: 1px solid var(--os-line);
        }
        .os-id { display: flex; align-items: center; gap: 10px; }
        .os-id .os-name { font-weight: 800; letter-spacing: 3px; color: var(--os-teal); font-size: 13px; }
        .os-id .os-tag { font-size: 10px; color: var(--os-amber); border: 1px solid var(--os-amber);
          border-radius: 4px; padding: 1px 6px; letter-spacing: 1px; opacity: 0.9; }
        .os-id .chapter { font-size: 10px; color: var(--os-muted); letter-spacing: 1.5px; }
        .tabs { display: flex; gap: 6px; }
        .tab-btn {
          background: transparent; color: var(--os-muted); border: 1px solid transparent;
          border-radius: 6px; padding: 6px 12px; cursor: pointer; font-size: 12px; letter-spacing: 0.5px;
        }
        .tab-btn:hover { color: var(--os-ink); }
        .tab-btn.active { background: var(--os-panel-2); border-color: var(--os-teal-dim); color: var(--os-teal); font-weight: 700; }
        .tab-btn .pip { background: var(--os-amber); color: #1a1205; border-radius: 9px; padding: 0 6px; margin-left: 6px; font-size: 10px; font-weight: 800; }
        .content { flex: 1; padding: 18px; overflow: auto; position: relative; z-index: 6; }
        .content.browser-mode { display: flex; flex-direction: column; min-height: 0; padding: 10px; overflow: hidden; }

        .level-card {
          display: flex; justify-content: space-between; align-items: center;
          padding: 11px 13px; margin-bottom: 9px; border-radius: 8px;
          background: var(--os-panel); border: 1px solid var(--os-line);
        }
        .level-card.locked { opacity: 0.5; }
        .level-card.current { border-color: var(--os-teal); box-shadow: inset 0 0 0 1px rgba(53,224,208,0.2); }
        .level-card .meta { font-size: 11px; color: var(--os-muted); letter-spacing: 0.4px; }
        .pill-status { font-size: 10px; letter-spacing: 1px; padding: 1px 6px; border-radius: 4px; border: 1px solid var(--os-line); color: var(--os-muted); }
        .pill-status.completed { color: var(--os-teal); border-color: var(--os-teal-dim); }
        .pill-status.in_progress { color: var(--os-amber); border-color: var(--os-amber); }

        .btn {
          background: var(--os-teal); color: #04110f;
          border: 0; border-radius: 6px; padding: 7px 14px; cursor: pointer; font-weight: 700; letter-spacing: 0.5px;
        }
        .btn:hover { filter: brightness(1.08); }
        .btn:disabled { opacity: 0.4; cursor: not-allowed; }
        .btn.ghost { background: transparent; border: 1px solid var(--os-teal-dim); color: var(--os-teal); }

        iframe.lab-frame { width: 100%; height: 100%; min-height: 360px; border: 1px solid var(--os-teal-dim); border-radius: 8px; background: #fff; }
        .breach-session { display: flex; flex-direction: column; height: 100%; gap: 10px; }
        .breach-session .lab-frame { flex: 1; min-height: 200px; }
        .breach-keys { max-height: 26vh; overflow: auto; border-top: 1px solid var(--os-line); padding-top: 10px; flex-shrink: 0; }
        .status-bar { padding: 8px 16px; font-size: 12px; background: #04080e; border-top: 1px solid var(--os-line); color: var(--os-teal); position: relative; z-index: 6; }
        .muted { color: var(--os-muted); }

        .key-row { padding: 11px 13px; margin-bottom: 9px; border-radius: 8px; background: var(--os-panel); border: 1px solid var(--os-line); }
        .key-row.done { border-color: var(--os-teal-dim); color: var(--os-teal); }
        .key-form { display: flex; gap: 8px; margin-top: 8px; }
        .key-form input { flex: 1; }
        .browser-shell { display: flex; flex-direction: column; flex: 1; width: 100%; height: 100%; min-height: 0; border: 1px solid #22324d; border-radius: 10px; overflow: hidden; background: #0c1424; box-shadow: 0 12px 32px rgba(0,0,0,.45); }
        .browser-tabbar { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 7px 10px 0; background: #09101d; border-bottom: 1px solid #1b2942; }
        .browser-tabs-left { display: flex; align-items: center; gap: 10px; min-width: 0; }
        .win-dots { display: flex; gap: 5px; padding: 0 4px 7px; }
        .win-dots span { width: 9px; height: 9px; border-radius: 50%; display: inline-block; }
        .win-dots .r { background: #ff5f56; } .win-dots .y { background: #ffbd2e; } .win-dots .g { background: #27c93f; }
        .browser-tab { display: inline-flex; align-items: center; gap: 7px; background: #131f35; color: #e6f2ff; border: 1px solid #22324d; border-bottom: none; border-radius: 7px 7px 0 0; padding: 6px 12px; font-size: 12px; max-width: 280px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .browser-tab .dot { width: 7px; height: 7px; border-radius: 50%; background: var(--os-teal); flex-shrink: 0; }
        .open-ext-btn { display: inline-flex; align-items: center; gap: 5px; background: rgba(53,224,216,.12); border: 1px solid var(--os-teal-dim); color: var(--os-teal); border-radius: 6px; padding: 4px 10px; font-size: 11px; font-weight: 600; text-decoration: none; margin-bottom: 6px; cursor: pointer; }
        .open-ext-btn:hover { background: rgba(53,224,216,.22); }
        .address-bar { display: flex; gap: 6px; align-items: center; padding: 7px 10px; background: #131f35; border-bottom: 1px solid #1b2942; }
        .nav-btn { background: #0b1322; border: 1px solid #22324d; color: #9ab3cf; border-radius: 6px; width: 28px; height: 28px; display: inline-flex; align-items: center; justify-content: center; cursor: pointer; font-size: 13px; }
        .nav-btn:hover { border-color: var(--os-teal-dim); color: #fff; }
        .omnibox { display: flex; align-items: center; flex: 1; gap: 6px; background: #080f1c; border: 1px solid #22324d; border-radius: 999px; padding: 3px 10px 3px 12px; }
        .omnibox:focus-within { border-color: var(--os-teal); }
        .omnibox .ssl { color: #3cd070; font-size: 11px; white-space: nowrap; }
        .omnibox .origin { color: #7e97b8; font-size: 12px; white-space: nowrap; }
        .omnibox input { flex: 1; background: transparent; border: none; padding: 4px 2px; font-size: 12.5px; color: #eef6ff; }
        .omnibox input:focus { outline: none; }
        .browser-shell .lab-frame { flex: 1; width: 100%; height: 100%; min-height: 0; border: none; background: #fff; }
        .brief { line-height: 1.7; max-width: 760px; }
        .brief h2, .brief h3 { color: var(--os-teal); letter-spacing: 0.5px; }
        .brief code, code { background: var(--os-panel-2); color: var(--os-amber); padding: 1px 5px; border-radius: 4px; }
        input { background: #091220; border: 1px solid var(--os-line); color: var(--os-ink); border-radius: 6px; padding: 8px 11px; font-size: 13px; }
        input:focus { outline: none; border-color: var(--os-teal); }

        /* Inbox \u2014 the story thread. */
        .mail { border: 1px solid var(--os-line); border-radius: 9px; margin-bottom: 11px; overflow: hidden; background: var(--os-panel); }
        .mail.unread { border-color: var(--os-amber); }
        .mail.signal { background: linear-gradient(180deg, #16120a, #0c0a06); border-color: var(--os-amber); }
        .mail .mail-head { display: flex; justify-content: space-between; align-items: center; padding: 10px 13px; border-bottom: 1px solid var(--os-line); }
        .mail .from { font-weight: 700; }
        .mail.signal .from { color: var(--os-amber); }
        .mail .subject { font-size: 13px; }
        .mail .tag { font-size: 9px; letter-spacing: 1px; padding: 1px 6px; border-radius: 4px; border: 1px solid var(--os-line); color: var(--os-muted); }
        .mail .mail-body { padding: 12px 14px; line-height: 1.65; font-size: 13px; }
        .mail .mail-body p { margin: 0 0 8px 0; }
        .chapter-head { font-size: 10px; letter-spacing: 2px; color: var(--os-muted); margin: 4px 0 10px; border-bottom: 1px dashed var(--os-line); padding-bottom: 5px; }

        /* Boot / sign-in gate \u2014 OceanBay OS lock screen the player has tapped into. */
        .boot { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; text-align: center; gap: 4px; }
        .boot .os-logo { font-weight: 800; letter-spacing: 6px; color: var(--os-teal); font-size: 20px; }
        .boot .os-sub { color: var(--os-muted); font-size: 12px; letter-spacing: 1px; margin-bottom: 4px; }
        .boot .intrusion { color: var(--os-amber); font-size: 11px; letter-spacing: 2px; border: 1px solid var(--os-amber); border-radius: 4px; padding: 3px 9px; margin: 10px 0 18px; }
        .boot form { display: flex; flex-direction: column; gap: 10px; width: 300px; }
        .boot .row { display: flex; flex-direction: column; gap: 4px; text-align: left; }
        .boot label { font-size: 10px; letter-spacing: 1.5px; color: var(--os-muted); }
        .boot .switch { font-size: 12px; color: var(--os-muted); margin-top: 6px; }
        .boot .switch a { color: var(--os-teal); cursor: pointer; text-decoration: underline; }
        .boot .err { color: var(--os-red); font-size: 12px; min-height: 16px; }
      </style>

      <div class="hud-pill" data-testid="hud-pill">
        <span class="brand"><span class="brand-dot"></span>REDPROMPT</span>
        <span class="sep"></span>
        <span class="mono" data-testid="hud-rank">${esc(rank)} \xB7 ${xp} XP</span>
        <span class="mono" data-testid="hud-money">$${money.toLocaleString("en-US")}</span>
        <span class="mono wanted" data-testid="hud-wanted">${wanted > 0 ? "\u2605".repeat(wanted) : "CLEAN"}</span>
        ${unread > 0 ? `<span class="badge">${unread} new</span>` : ""}
        <button class="tab-btn" id="toggle-laptop-btn">${this.openState ? "Close (P)" : "Terminal (P)"}</button>
      </div>

      <div class="laptop ${this.breach ? "breach" : ""}" data-testid="laptop-shell">
        <div class="topbar">
          <div class="os-id">
            <span class="os-name">RP-TERM</span>
            <span class="os-tag">UNAUTHORIZED SESSION</span>
            ${chapterLabel ? `<span class="chapter mono">${esc(chapterLabel)}</span>` : ""}
            ${progressLabel ? `<span class="chapter mono">${esc(progressLabel)}</span>` : ""}
          </div>
          ${this.breach ? `<div class="breach-tag mono">BREACHED \u2014 <b>${esc(this.levels.find((l) => l.id === this.activeLabId)?.title ?? this.activeLabId ?? "")}</b></div>
               <button class="tab-btn ${this.breachInfoOpen ? "active" : ""}" id="toggle-breach-info-btn">${this.breachInfoOpen ? "Target App" : "Mission Info / \u0627\u0644\u062A\u0639\u0644\u064A\u0645\u0627\u062A"}</button>
               <button class="disconnect-btn" id="close-laptop-btn">DISCONNECT (ESC)</button>` : `<div class="tabs">
            <button class="tab-btn ${this.activeTab === "missions" ? "active" : ""}" data-tab="missions">Targets</button>
            <button class="tab-btn ${this.activeTab === "brief" ? "active" : ""}" data-tab="brief">Brief</button>
            <button class="tab-btn ${this.activeTab === "browser" ? "active" : ""}" data-tab="browser">Session</button>
            <button class="tab-btn ${this.activeTab === "keys" ? "active" : ""}" data-tab="keys">Keys</button>
            <button class="tab-btn ${this.activeTab === "inbox" ? "active" : ""}" data-tab="inbox">Signal${unread > 0 ? `<span class="pip">${unread}</span>` : ""}</button>
          </div>
          <button class="tab-btn" id="close-laptop-btn">ESC</button>`}
        </div>

        <div class="content${this.authed !== false && this.activeTab === "browser" && !this.breachInfoOpen && this.activeLab ? " browser-mode" : ""}">
          ${this.authed === false ? this.renderBoot() : this.renderTabBody(labUrl)}
        </div>

        <div class="status-bar mono" data-testid="status-bar">${esc(this.statusMessage)}</div>
      </div>
    `;
      const frameKey = this.activeTab === "browser" && this.activeLab && this.authed !== false ? `${this.activeLab.host}|${this.browserPath}|${this.navSeq}` : null;
      const oldFrame = root.querySelector('[data-testid="lab-iframe"]');
      const oldAuthForm = root.querySelector("#auth-form");
      const activeInput = root.activeElement instanceof HTMLInputElement ? root.activeElement : null;
      const savedInput = activeInput ? {
        id: activeInput.id,
        keyForm: activeInput.closest("form")?.getAttribute("data-key-form"),
        value: activeInput.value,
        start: activeInput.selectionStart,
        end: activeInput.selectionEnd
      } : null;
      if (this.authed === false && oldAuthForm && oldAuthForm.dataset.mode === this.authMode) {
        const next = document.createElement("template");
        next.innerHTML = html;
        for (const sel of ["style", ".hud-pill", ".status-bar", "#auth-form .err"]) {
          const fresh = next.content.querySelector(sel);
          const current = root.querySelector(sel);
          if (fresh && current)
            current.replaceWith(fresh);
        }
        const nextBtn = next.content.querySelector('#auth-form button[type="submit"]');
        const curBtn = root.querySelector('#auth-form button[type="submit"]');
        if (nextBtn && curBtn) {
          curBtn.disabled = nextBtn.disabled;
          curBtn.textContent = nextBtn.textContent;
        }
        return;
      }
      if (frameKey && oldFrame && oldFrame.dataset.key === frameKey) {
        const next = document.createElement("template");
        next.innerHTML = html;
        for (const sel of ["style", ".hud-pill", ".topbar", ".status-bar", "#lab-address-form", ".breach-keys"]) {
          const fresh = next.content.querySelector(sel);
          const current = root.querySelector(sel);
          if (fresh && current)
            current.replaceWith(fresh);
        }
      } else {
        root.innerHTML = html;
        const frame2 = root.querySelector('[data-testid="lab-iframe"]');
        if (frame2 && frameKey)
          frame2.dataset.key = frameKey;
      }
      if (savedInput) {
        const restored = savedInput.id ? root.getElementById(savedInput.id) : savedInput.keyForm ? root.querySelector(`form[data-key-form="${savedInput.keyForm}"] input`) : null;
        if (restored instanceof HTMLInputElement) {
          restored.value = savedInput.value;
          restored.focus();
          if (savedInput.start !== null && savedInput.end !== null) {
            restored.setSelectionRange(savedInput.start, savedInput.end);
          }
        }
      }
      root.getElementById("toggle-laptop-btn")?.addEventListener("click", () => this.toggle());
      root.getElementById("close-laptop-btn")?.addEventListener("click", () => this.close());
      root.getElementById("toggle-breach-info-btn")?.addEventListener("click", () => {
        this.breachInfoOpen = !this.breachInfoOpen;
        this.render();
      });
      root.getElementById("enter-target-btn")?.addEventListener("click", () => {
        this.breachInfoOpen = false;
        this.render();
      });
      root.querySelectorAll("[data-tab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          this.activeTab = btn.dataset.tab;
          this.render();
          if (this.activeTab === "missions" || this.activeTab === "keys")
            void this.refreshLevels();
          if (this.activeTab === "inbox")
            void this.sweepInboxRead();
        });
      });
      root.querySelectorAll("[data-start-lab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const labId = btn.dataset.startLab;
          if (labId)
            void this.launchLab(labId);
        });
      });
      root.querySelectorAll("form[data-key-form]").forEach((form) => {
        form.addEventListener("submit", (e) => {
          e.preventDefault();
          const keyId = form.dataset.keyForm;
          const flag = form.querySelector("input").value.trim();
          if (this.activeLabId && keyId && flag)
            void this.submitFlag(this.activeLabId, keyId, flag);
        });
      });
      root.querySelectorAll("[data-hint]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const n = Number(btn.dataset.hint);
          if (this.activeLabId && n > 0)
            void this.revealHint(this.activeLabId, n);
        });
      });
      const addressForm = root.getElementById("lab-address-form");
      addressForm?.addEventListener("submit", (e) => {
        e.preventDefault();
        this.navigateLab(root.getElementById("lab-address").value);
      });
      root.getElementById("browser-reload-btn")?.addEventListener("click", () => {
        this.navigateLab(this.browserPath);
      });
      root.getElementById("browser-home-btn")?.addEventListener("click", () => {
        this.navigateLab("/");
      });
      const frame = root.querySelector('[data-testid="lab-iframe"]');
      if (frame && !frame.dataset.bound) {
        frame.dataset.bound = "1";
        frame.addEventListener("load", () => {
          this.ticketUsed = true;
        });
      }
      const authForm = root.getElementById("auth-form");
      authForm?.addEventListener("submit", (e) => {
        e.preventDefault();
        const u = root.getElementById("auth-username")?.value.trim() ?? "";
        const em = root.getElementById("auth-email")?.value.trim() ?? "";
        const pw = root.getElementById("auth-password")?.value ?? "";
        if (u && pw)
          void this.submitAuth(u, em, pw);
      });
      root.getElementById("auth-switch")?.addEventListener("click", () => {
        this.authMode = this.authMode === "login" ? "register" : "login";
        this.authError = null;
        this.render();
      });
    }
    renderBoot() {
      const isReg = this.authMode === "register";
      return `
      <div class="boot">
        <div class="os-logo">REDPROMPT</div>
        <div class="os-sub mono">PLAYER ACCOUNT // \u062D\u0633\u0627\u0628 \u0627\u0644\u0644\u0627\u0639\u0628 \u0627\u0644\u0634\u062E\u0635\u064A</div>
        <div class="intrusion" dir="rtl" style="letter-spacing:0;font-size:12.5px;line-height:1.5;max-width:340px;">
          \u0623\u0646\u0634\u0626 \u062D\u0633\u0627\u0628\u064B\u0627 \u062C\u062F\u064A\u062F\u064B\u0627 \u0623\u0648 \u0633\u062C\u0651\u0644 \u062F\u062E\u0648\u0644\u0643 \u0644\u062D\u0641\u0638 \u062A\u0642\u062F\u0645\u0643\u060C \u0627\u0644\u0644\u0627\u0628\u0627\u062A \u0627\u0644\u0645\u0643\u062A\u0645\u0644\u0629\u060C \u0648\u0627\u0644\u0631\u0635\u064A\u062F \u062F\u0627\u062E\u0644 \u0627\u0644\u0645\u062F\u064A\u0646\u0629.
        </div>
        <form id="auth-form" data-mode="${this.authMode}">
          <div class="row">
            <label>\u0627\u0633\u0645 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645 / USERNAME</label>
            <input id="auth-username" autocomplete="username" spellcheck="false" placeholder="tommy" />
          </div>
          ${isReg ? `<div class="row"><label>\u0627\u0644\u0628\u0631\u064A\u062F \u0627\u0644\u0625\u0644\u0643\u062A\u0631\u0648\u0646\u064A (\u0627\u062E\u062A\u064A\u0627\u0631\u064A) / EMAIL</label><input id="auth-email" autocomplete="email" spellcheck="false" placeholder="you@vice.local" /></div>` : ""}
          <div class="row">
            <label>\u0643\u0644\u0645\u0629 \u0627\u0644\u0645\u0631\u0648\u0631 / PASSWORD</label>
            <input id="auth-password" type="password" autocomplete="${isReg ? "new-password" : "current-password"}" placeholder="\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022" />
          </div>
          <button class="btn" type="submit" ${this.authBusy ? "disabled" : ""}>
            ${this.authBusy ? "\u2026" : isReg ? "\u0625\u0646\u0634\u0627\u0621 \u062D\u0633\u0627\u0628 \u0648\u0628\u062F\u0621 \u0627\u0644\u0644\u0639\u0628 / Create Account" : "\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 / Sign In"}
          </button>
          <div class="err mono">${this.authError ? esc(this.authError) : ""}</div>
          <div class="switch">
            ${isReg ? "\u0639\u0646\u062F\u0643 \u062D\u0633\u0627\u0628 \u0628\u0627\u0644\u0641\u0639\u0644\u061F" : "\u0623\u0648\u0644 \u0645\u0631\u0629 \u062A\u0644\u0639\u0628\u061F"}
            <a id="auth-switch">${isReg ? "\u0633\u062C\u0651\u0644 \u062F\u062E\u0648\u0644\u0643" : "\u0623\u0646\u0634\u0626 \u062D\u0633\u0627\u0628 \u062C\u062F\u064A\u062F"}</a>
          </div>
        </form>
      </div>`;
    }
    renderKeysPanel(active) {
      if (!active)
        return `<p class="muted">Open a target to see its keys.</p>`;
      const keys = (active.keys ?? []).map((k) => {
        if (k.found) {
          return `<div class="key-row done"><strong>\u2713 ${esc(k.title)}</strong> <small>(${esc(k.id)})</small></div>`;
        }
        if (k.kind === "event") {
          return `<div class="key-row"><strong>${esc(k.title)}</strong> <small>(${esc(k.id)} \xB7 action)</small><br/>
            <small class="muted">No flag to type: this key counts the moment you pull it off inside the lab.</small></div>`;
        }
        return `<div class="key-row"><strong>${esc(k.title)}</strong> <small>(${esc(k.id)} \xB7 flag)</small>
          <form data-key-form="${esc(k.id)}" class="key-form">
            <input placeholder="RP{...}" spellcheck="false" />
            <button class="btn" type="submit">Submit</button>
          </form></div>`;
      }).join("");
      const hints = (active.hint_costs ?? []).map((cost, i) => `<button class="tab-btn" data-hint="${i + 1}" style="border:1px solid var(--os-line)">Hint ${i + 1} (\u2212${cost} XP)</button>`).join(" ");
      return `
      <h3 style="margin-top:0">${esc(active.title)} \xB7 ${active.keys_found}/${active.total_keys} keys</h3>
      ${keys}
      ${hints ? `<div style="margin-top:12px">${hints}</div>` : ""}
    `;
    }
    renderTabBody(labUrl) {
      const active = this.levels.find((l) => l.id === this.activeLabId) ?? null;
      if (this.activeTab === "missions") {
        if (this.levels.length === 0) {
          return `<p class="muted">No targets loaded yet.</p>`;
        }
        return this.levels.map((lvl) => {
          const locked = lvl.status === "locked";
          const needs = [];
          if (lvl.requires?.length)
            needs.push(`finish ${lvl.requires.map((r) => esc(r.title)).join(" + ")}`);
          if (lvl.keys_required)
            needs.push(`collect ${lvl.keys_required} keys in total`);
          const why = locked && needs.length ? `<br/><small class="muted">Opens when you ${needs.join(" and ")}</small>` : "";
          const st = lvl.status;
          return `
          <div class="level-card ${locked ? "locked" : ""} ${lvl.id === this.activeLabId ? "current" : ""}" data-lab-id="${esc(lvl.id)}">
            <div>
              <strong>${esc(lvl.title)}</strong>
              <span class="pill-status ${esc(st)}">${STATUS_LABEL[st] ?? esc(st)}</span><br/>
              <span class="meta">${esc(lvl.difficulty)} \xB7 ${esc(lvl.zone)} \xB7 keys ${lvl.keys_found}/${lvl.total_keys}</span>${why}
            </div>
            <button class="btn" data-start-lab="${esc(lvl.id)}" ${locked ? "disabled" : ""}>
              ${locked ? "Locked" : lvl.id === this.activeLabId ? "Reopen" : "Open"}
            </button>
          </div>`;
        }).join("");
      }
      if (this.activeTab === "brief") {
        if (!this.activeLabId)
          return `<p class="muted">Open a target to read its brief.</p>`;
        if (this.briefText === null)
          return `<p class="muted">No brief for this target yet.</p>`;
        return `<div class="brief" dir="auto">${briefHtml(this.briefText)}</div>`;
      }
      if (this.activeTab === "browser") {
        if (!labUrl) {
          return `<p class="muted">Open a target from Targets to start its isolated session.</p>`;
        }
        const origin = `${this.labProtocol}://${this.activeLab.host}`;
        const extUrl = this.getExternalLabUrl() ?? labUrl;
        const tabTitle = esc(active?.title ?? this.activeLabId ?? "Target Node");
        const addressBar = `
        <div class="browser-tabbar">
          <div class="browser-tabs-left">
            <div class="win-dots"><span class="r"></span><span class="y"></span><span class="g"></span></div>
            <div class="browser-tab"><span class="dot"></span><span>${tabTitle}</span></div>
          </div>
          <a href="${esc(extUrl)}" target="_blank" rel="noopener" class="open-ext-btn">\u0641\u062A\u062D \u0641\u064A \u062A\u0628\u0648\u064A\u0628 \u062C\u062F\u064A\u062F \u2197</a>
        </div>
        <form id="lab-address-form" class="address-bar">
          <button class="nav-btn" id="browser-home-btn" type="button" title="Home">\u2302</button>
          <button class="nav-btn" id="browser-reload-btn" type="button" title="Reload">\u21BB</button>
          <div class="omnibox">
            <span class="ssl">\u{1F512}</span>
            <span class="origin mono">${esc(origin)}</span>
            <input id="lab-address" value="${esc(this.browserPath)}" placeholder="/robots.txt \u0623\u0648 /path?query" spellcheck="false" />
          </div>
          <button class="btn" type="submit">Go</button>
        </form>`;
        const frame = `<iframe class="lab-frame" data-testid="lab-iframe" src="${esc(labUrl)}" sandbox="allow-forms allow-scripts allow-same-origin"></iframe>`;
        const browserShell = `<div class="browser-shell">${addressBar}${frame}</div>`;
        if (this.breach && this.breachInfoOpen) {
          const title = active?.title ?? this.activeLabId ?? "Target Node";
          const briefSection = this.briefText ? `<div class="brief" dir="auto" style="border-top:1px solid var(--os-line);padding-top:12px;">${briefHtml(this.briefText)}</div>` : `<p class="muted">Loading mission brief...</p>`;
          return `
          <div class="breach-info-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
              <div>
                <div class="mono" style="font-size:11px;color:var(--os-amber);letter-spacing:.14em;">MISSION BRIEFING // ${esc(this.activeLabId ?? "")}</div>
                <h2 style="margin:4px 0 0;font-size:18px;color:#fff;">${esc(title)}</h2>
              </div>
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                <a href="${esc(extUrl)}" target="_blank" rel="noopener" class="open-ext-btn" style="margin:0;padding:8px 12px;font-size:12px;">\u0641\u062A\u062D \u0641\u064A \u0645\u062A\u0635\u0641\u062D \u062C\u062F\u064A\u062F \u2197</a>
                <button class="enter-target-btn" id="enter-target-btn">\u062F\u062E\u0648\u0644 \u0627\u0644\u0646\u0638\u0627\u0645 \u0627\u0644\u0645\u0633\u062A\u0647\u062F\u0641 / Enter Target System \u2192</button>
              </div>
            </div>
            <div class="breach-info-grid">
              <div class="breach-info-box" dir="rtl">
                <h4>\u0641\u0643\u0631\u0629 \u0627\u0644\u0645\u0647\u0645\u0629 \u0648\u0627\u0644\u0645\u0637\u0644\u0648\u0628 (\u0627\u0644\u0639\u0631\u0628\u064A\u0629)</h4>
                \u0627\u0644\u0645\u062F\u064A\u0646\u0629 \u0639\u0628\u0627\u0631\u0629 \u0639\u0646 \u0634\u0628\u0643\u0629 \u0645\u062A\u0631\u0627\u0628\u0637\u0629 \u2014 \u0643\u0644 \u0645\u0628\u0646\u0649 \u064A\u0645\u062B\u0651\u0644 \u0647\u062F\u0641\u0627\u064B \u062D\u0642\u064A\u0642\u064A\u0627\u064B. \u0623\u0646\u062A \u0627\u0644\u0622\u0646 \u062F\u0627\u062E\u0644 \u0646\u0638\u0627\u0645 \u0645\u0639\u0632\u0648\u0644 \u0644\u0640 <strong>${esc(title)}</strong>.
                \u0627\u0641\u062D\u0635 \u0627\u0644\u0645\u0648\u0642\u0639 \u0623\u0648 \u0648\u0627\u062C\u0647\u0629 \u0627\u0644\u0640 API \u0648\u0627\u0643\u062A\u0634\u0641 \u0627\u0644\u062B\u063A\u0631\u0629 \u0628\u0646\u0641\u0633\u0643\u060C \u0627\u0633\u062A\u062E\u0631\u062C \u0627\u0644\u0645\u0641\u062A\u0627\u062D (<code>RP{...}</code> \u0623\u0648 \u0646\u0641\u0651\u0630 \u0627\u0644\u062A\u0623\u062B\u064A\u0631 \u0627\u0644\u0645\u0637\u0644\u0648\u0628)\u060C
                \u062B\u0645 \u062A\u0648\u062C\u0651\u0647 \u0625\u0644\u0649 <strong>\u0646\u0642\u0637\u0629 \u062A\u0633\u0644\u064A\u0645 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A (Whistler Dead-Drop)</strong> \u0627\u0644\u0645\u062D\u062F\u062F\u0629 \u0639\u0644\u0649 \u0627\u0644\u062E\u0631\u064A\u0637\u0629 \u0644\u062A\u0633\u0644\u064A\u0645 \u0627\u0644\u0645\u0641\u062A\u0627\u062D \u0648\u0641\u062A\u062D \u0627\u0644\u0647\u062F\u0641 \u0627\u0644\u062A\u0627\u0644\u064A.
              </div>
              <div class="breach-info-box" dir="ltr">
                <h4>HOW IT WORKS &amp; OBJECTIVE (ENGLISH)</h4>
                Vice City is an interconnected network \u2014 each building hosts a real isolated target. You are inside <strong>${esc(title)}</strong>.
                Inspect the app, find the vulnerability on your own, capture the key (<code>RP{...}</code> or trigger the required impact),
                and head to the <strong>Whistler Dead-Drop</strong> on the map to submit it and unlock the next node.
              </div>
            </div>
            ${briefSection}
          </div>`;
        }
        if (this.breach) {
          return `<div class="breach-session">${browserShell}</div>`;
        }
        return browserShell;
      }
      if (this.activeTab === "keys") {
        return this.renderKeysPanel(active);
      }
      if (this.inbox.length === 0) {
        return `<p class="muted">No signal yet. Stay in the city.</p>`;
      }
      const byChapter = /* @__PURE__ */ new Map();
      for (const m of this.inbox) {
        const ch = m.chapter ?? 0;
        if (!byChapter.has(ch))
          byChapter.set(ch, []);
        byChapter.get(ch).push(m);
      }
      return [...byChapter.keys()].sort((a, b) => a - b).map((ch) => {
        const head = `<div class="chapter-head mono">${esc(CHAPTER_LABEL[ch] ?? `CH.${ch}`)}</div>`;
        const items = byChapter.get(ch).map((m) => {
          const signal = SIGNAL_SENDERS.has(m.from.trim().toLowerCase());
          const cls = `mail ${m.read === false ? "unread" : ""} ${signal ? "signal" : ""}`;
          const tag = signal ? "INCOMING SIGNAL" : "SYSTEM NOTICE";
          return `
              <div class="${cls}">
                <div class="mail-head">
                  <span><span class="from">${esc(m.from)}</span> <span class="muted">\xB7 ${esc(m.subject)}</span></span>
                  <span class="tag mono">${tag}</span>
                </div>
                <div class="mail-body">${briefHtml(m.body)}</div>
              </div>`;
        }).join("");
        return head + items;
      }).join("");
    }
  };
  function registerOverlayElement(tagName = "redprompt-laptop") {
    if (!customElements.get(tagName)) {
      customElements.define(tagName, RedPromptLaptopElement);
    }
  }

  // redprompt/packages/overlay/dist/cinematic.js
  var Z_TOP = 2147483e3;
  var sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  var TITLE_CITY = "\u0641\u0627\u064A\u0633 \u0633\u064A\u062A\u064A";
  var TITLE_YEAR = "1986";
  var INTRO_LINES = [
    "\u0639\u0645\u0644\u064A\u0629 \u0627\u062E\u062A\u0631\u0627\u0642 \u0643\u0628\u0631\u0649 \u0639\u0644\u0649 \u0648\u0634\u0643 \u0623\u0646 \u062A\u0628\u062F\u0623.",
    "\u062E\u0644\u0641 \u0648\u0627\u062C\u0647\u0629 \u0627\u0644\u0645\u062F\u064A\u0646\u0629 \u0627\u0644\u0647\u0627\u062F\u0626\u0629\u060C \u062A\u062F\u0648\u0631 \u062D\u0631\u0628 \u062E\u0641\u064A\u0629 \u0639\u0644\u0649 \u0627\u0644\u0645\u0639\u0644\u0648\u0645\u0627\u062A.",
    "\u0645\u0647\u0645\u0651\u062A\u0643: \u0627\u062E\u062A\u0631\u0627\u0642 \u0627\u0644\u0634\u0628\u0643\u0629 \u0648\u0627\u0644\u0648\u0635\u0648\u0644 \u0625\u0644\u0649 \u0627\u0644\u062D\u0642\u064A\u0642\u0629."
  ];
  function createColdOpen(deps) {
    let host = null;
    let root = null;
    let playing = false;
    let skipped = false;
    let skipResolve = null;
    let startPos = null;
    let onKey = null;
    let voice = null;
    let bed = null;
    const startBed = () => {
      if (!deps.assets)
        return;
      const loop = (name) => {
        const track = new Audio(`${deps.assets}${name}`);
        track.loop = true;
        track.volume = 0.4;
        return track;
      };
      const own = loop("scene.mp3");
      own.addEventListener("error", () => {
        if (bed !== own)
          return;
        bed = loop("score.wav");
        void bed.play().catch(() => {
        });
      }, { once: true });
      bed = own;
      void own.play().catch(() => {
      });
    };
    const sfx = (name, volume = 0.6) => {
      if (!deps.assets || skipped)
        return;
      const clip = new Audio(`${deps.assets}${name}.wav`);
      clip.volume = volume;
      void clip.play().catch(() => {
      });
    };
    const say = (id) => {
      voice?.pause();
      if (!deps.assets || skipped)
        return Promise.resolve();
      const clip = new Audio(`${deps.assets}vo-${id}.wav`);
      voice = clip;
      return new Promise((resolve2) => {
        const done = () => resolve2();
        clip.addEventListener("ended", done, { once: true });
        clip.addEventListener("error", done, { once: true });
        setTimeout(done, 25e3);
        void clip.play().catch(done);
      });
    };
    const hush = () => {
      voice?.pause();
      bed?.pause();
      voice = bed = null;
    };
    const thud = () => {
      try {
        const ctx = new AudioContext();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.setValueAtTime(140, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(45, ctx.currentTime + 0.18);
        gain.gain.setValueAtTime(0.6, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(1e-3, ctx.currentTime + 0.28);
        osc.connect(gain).connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.3);
        osc.onended = () => void ctx.close();
      } catch {
      }
    };
    const onMap = (p) => ({ left: (p.x + 2e3) / 4e3 * 100, top: (2e3 - p.y) / 4e3 * 100 });
    const stamp = (i) => {
      const card = q(".stamp-card");
      card.querySelectorAll(".dot").forEach((d) => d.remove());
      const frame = card.querySelector(".mini");
      for (const node of deps.networkNodes ?? []) {
        const at = onMap(node.pos);
        const dot = el("div", node.kind === "core" ? "dot core" : "dot mesh");
        dot.style.left = `${at.left}%`;
        dot.style.top = `${at.top}%`;
        frame.appendChild(dot);
      }
      deps.waypoints.slice(0, i + 1).forEach((wp, n) => {
        const at = onMap(wp.pos);
        const dot = el("div", n === i ? "dot now" : "dot");
        dot.style.left = `${at.left}%`;
        dot.style.top = `${at.top}%`;
        frame.appendChild(dot);
      });
      card.classList.remove("hidden");
      card.animate([{ opacity: 0, transform: "translateX(24px)" }, { opacity: 1, transform: "none" }], { duration: 300, fill: "forwards" });
      const ink = card.querySelector(".ink");
      ink.animate([
        { opacity: 0, transform: "rotate(-11deg) scale(2.6)", offset: 0 },
        { opacity: 0, transform: "rotate(-11deg) scale(2.6)", offset: 0.55 },
        { opacity: 1, transform: "rotate(-11deg) scale(.92)", offset: 0.82 },
        { opacity: 0.95, transform: "rotate(-11deg) scale(1)", offset: 1 }
      ], { duration: 800, fill: "forwards", easing: "ease-in" });
      setTimeout(() => {
        if (!skipped && playing)
          thud();
      }, 640);
    };
    const beat = (ms) => new Promise((resolve2) => {
      if (skipped)
        return resolve2();
      let done = false;
      const finish = () => {
        if (done)
          return;
        done = true;
        skipResolve = null;
        resolve2();
      };
      skipResolve = finish;
      setTimeout(finish, ms);
    });
    const until = (work, ms, fallback) => {
      let value = fallback;
      const gate = beat(ms);
      const release = skipResolve;
      void work.then((v) => {
        value = v;
        release?.();
      });
      return gate.then(() => value);
    };
    const requestSkip = () => {
      if (!playing)
        return;
      skipped = true;
      skipResolve?.();
    };
    const el = (tag, cls, html) => {
      const n = document.createElement(tag);
      if (cls)
        n.className = cls;
      if (html != null)
        n.innerHTML = html;
      return n;
    };
    const style = `
    :host { all: initial; }
    .wrap {
      position: fixed; inset: 0; z-index: ${Z_TOP};
      font-family: "Cairo", "Tajawal", "Segoe UI", Tahoma, "SF Mono", ui-monospace, monospace;
      color: #e8fbff; overflow: hidden; cursor: default;
      opacity: 0; transition: opacity .6s ease;
      --teal: #35e0d8; --amber: #ffb152; --red: #e5243b; --ink: #02060b;
    }
    .wrap.show { opacity: 1; }
    /* Black dim/veil layers \u2014 plain opacity, never backdrop-filter (too costly over the WASM canvas). */
    .dim { position: absolute; inset: 0; background: var(--ink); opacity: 0; transition: opacity .8s ease; }
    .veil { position: absolute; inset: 0; background: #000; opacity: 0; transition: opacity .45s ease; }
    .grain {
      position: absolute; inset: 0; pointer-events: none; opacity: .06; mix-blend-mode: screen;
      background-image: repeating-linear-gradient(0deg, rgba(255,255,255,.25) 0 1px, transparent 1px 3px);
    }
    .stage { position: absolute; inset: 0; display: grid; place-items: center; text-align: center; padding: 6vmin; }
    .hidden { display: none !important; }

    .city { font-size: clamp(34px, 9vw, 120px); font-weight: 800; letter-spacing: 0; direction: rtl;
            color: var(--teal); text-shadow: 0 0 28px rgba(53,224,216,.45); margin: 0; }
    .year { font-size: clamp(14px, 2.4vw, 26px); letter-spacing: 1.1em; color: var(--amber);
            margin: .4em 0 0 1.1em; opacity: .9; }
    .lines { margin-top: 7vmin; display: grid; gap: .6em; }
    .lines p { margin: 0; font-size: clamp(14px, 2.2vw, 24px); letter-spacing: 0; color: #cfe9ee; direction: rtl; }

    .file { width: min(640px, 86vw); border: 1px solid rgba(53,224,216,.35); background: rgba(3,10,16,.72);
            box-shadow: 0 0 60px rgba(0,0,0,.6); text-align: right; direction: rtl; padding: 26px 28px; position: relative; }
    .file h3 { margin: 0 0 4px; font-size: 12px; letter-spacing: .04em; color: var(--teal); }
    .file .stamp { position: absolute; top: 16px; left: -8px; transform: rotate(-7deg);
                   border: 2px solid var(--amber); color: var(--amber); padding: 4px 12px; font-size: 13px;
                   letter-spacing: 0; opacity: .9; }
    .row { margin: 18px 0 0; display: grid; grid-template-columns: 120px 1fr; gap: 14px; align-items: baseline; }
    .row .k { font-size: 11px; letter-spacing: 0; color: #6f8a90; }
    .row .v { font-size: 16px; letter-spacing: 0; color: #e8fbff; }
    .redact { background: #e8fbff; color: transparent; border-radius: 2px; padding: 0 .4em;
              animation: flick 2.2s steps(1) infinite; user-select: none; }
    @keyframes flick { 0%,92%,100% { opacity:.92 } 94% { opacity:.6 } 96% { opacity:1 } }
    .dark { color: var(--amber); }
    .quote { margin: 22px 0 0; font-style: italic; color: #a9cfd4; font-size: 14px; line-height: 1.5; }

    .map { width: min(860px, 94vw); }
    .map .cap { text-align: center; margin: 0 0 12px; }
    .map .cap b { color: var(--amber); letter-spacing: 0; font-size: 15px; }
    .map .cap span { display: block; color: #b6d8dd; font-size: 14px; margin-top: 4px; letter-spacing: 0; direction: rtl; }
    .map .hud { display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;
                font-family: "SF Mono", ui-monospace, Consolas, monospace; font-size: 11px; color: #6fa3aa; letter-spacing: .12em; }
    .map svg { width: 100%; height: auto; display: block; border: 1px solid rgba(53,224,216,.28);
               box-shadow: 0 0 50px rgba(0,0,0,.75), inset 0 0 30px rgba(53,224,216,.08); }
    .pin { opacity: 0; }
    .mesh-node { opacity: 0; transition: opacity .5s ease; }
    .mesh-node.on { opacity: 1; }
    .thread { stroke-dasharray: 1; stroke-dashoffset: 1; }
    .pulse-ring { transform-box: fill-box; transform-origin: center; animation: mapPulse 2.2s ease-out infinite; }
    @keyframes mapPulse { 0% { transform: scale(.8); opacity: .85; } 100% { transform: scale(1.85); opacity: 0; } }

    .bar { position: absolute; left: 0; right: 0; height: 12vh; background: #000; z-index: 2; transition: transform .5s cubic-bezier(.7,0,.3,1); }
    .bar.top { top: 0; transform: translateY(-100%); }
    .bar.bot { bottom: 0; height: 22vh; transform: translateY(100%); }
    .wrap.cine .bar.top { transform: translateY(0); }
    .wrap.cine .bar.bot { transform: translateY(0); }

    .lower { position: absolute; left: 7vw; right: 7vw; bottom: 5vh; z-index: 3; opacity: 0; transform: translateY(14px);
             transition: opacity .5s ease, transform .5s ease; direction: rtl; text-align: right; }
    .lower.on { opacity: 1; transform: translateY(0); }
    .lower .idx { color: var(--amber); font-size: 12px; letter-spacing: .4em; direction: ltr; unicode-bidi: isolate; display: block; }
    .lower .nm { color: var(--teal); font-size: clamp(26px, 5vw, 52px); font-weight: 800; letter-spacing: 0;
                 text-shadow: 0 0 22px rgba(53,224,216,.4); margin: 4px 0 2px; }
    .lower .lb { color: #dceef1; font-size: clamp(13px, 1.8vw, 18px); letter-spacing: 0; }
    .scan { position: absolute; inset: 0; z-index: 3; pointer-events: none; opacity: .18;
            background: repeating-linear-gradient(0deg, rgba(0,0,0,.6) 0 2px, transparent 2px 4px); }

    .end { text-align: center; }
    .end .brand { font-size: clamp(30px, 7vw, 78px); font-weight: 800; letter-spacing: .14em; color: #fff;
                  text-shadow: 0 0 30px rgba(53,224,216,.5); margin: 0; }
    .end .brand b { color: var(--teal); }
    .end .tag { margin-top: 1.2em; color: var(--amber); letter-spacing: 0; font-size: clamp(12px, 1.8vw, 16px); direction: rtl; }

    .stamp-card { position: absolute; z-index: 4; right: 3vw; top: 12vh; width: min(34vh, 30vw); }
    .stamp-card .mini { position: relative; width: 100%; aspect-ratio: 1; border: 2px solid #e8fbff;
                        box-shadow: 0 10px 40px rgba(0,0,0,.7); background: #99ccff center / cover no-repeat; }
    .stamp-card .dot { position: absolute; width: 9px; height: 9px; margin: -4.5px; border-radius: 50%;
                       background: #5b6b70; border: 1.5px solid #fff; }
    .stamp-card .dot.mesh { width: 5px; height: 5px; margin: -2.5px; background: rgba(53,224,216,.55); border: none; }
    .stamp-card .dot.core { width: 8px; height: 8px; margin: -4px; background: rgba(255,177,82,.85); border: 1px solid #02060b; }
    .stamp-card .dot.now { width: 14px; height: 14px; margin: -7px; background: #e5243b;
                           box-shadow: 0 0 0 7px rgba(229,36,59,.3); }
    .stamp-card .ink { position: absolute; left: -14%; bottom: -6%; opacity: 0; direction: rtl; text-align: center;
                       color: #e5243b; border: 4px double #e5243b; background: rgba(8,4,6,.78); padding: 5px 14px;
                       font: 800 clamp(13px, 2.4vh, 22px) "Segoe UI", Tahoma, sans-serif; }
    .stamp-card .ink small { display: block; font-size: .6em; letter-spacing: .35em; direction: ltr; }

    .skip { position: absolute; left: 22px; bottom: 18px; z-index: 5; color: #7fa7ad; font-size: 12px;
            letter-spacing: 0; opacity: .8; direction: rtl; }
    @media (prefers-reduced-motion: reduce) { * { transition: none !important; animation: none !important; } }
  `;
    const buildDom = () => {
      host = document.createElement("div");
      host.setAttribute("data-redprompt-coldopen", "");
      root = host.attachShadow({ mode: "open" });
      const wrap = el("div", "wrap");
      wrap.innerHTML = `
      <style>${style}</style>
      <div class="dim"></div>
      <div class="bar top"></div>
      <div class="bar bot"></div>
      <div class="stage s-title hidden">
        <div>
          <h1 class="city">${TITLE_CITY}</h1>
          <div class="year">${TITLE_YEAR}</div>
          <div class="lines">${INTRO_LINES.map((l) => `<p style="opacity:0">${l}</p>`).join("")}</div>
        </div>
      </div>
      <div class="stage s-file hidden">
        <div class="file">
          <div class="stamp">\u0633\u0631\u0651\u064A \u0644\u0644\u063A\u0627\u064A\u0629</div>
          <h3>\u0645\u0644\u0641 \u0645\u064A\u062F\u0627\u0646\u064A // \u0641\u0627\u064A\u0633 \u0633\u064A\u062A\u064A 1986</h3>
          <div class="row"><div class="k">\u0627\u0644\u0639\u0645\u064A\u0644</div><div class="v">Whistler</div></div>
          <div class="row"><div class="k">\u0627\u0644\u062D\u0627\u0644\u0629</div><div class="v dark">\u0627\u0646\u0642\u0637\u0639\u062A \u0627\u0644\u0625\u0634\u0627\u0631\u0629 \u2014 \u0645\u0641\u0642\u0648\u062F</div></div>
          <div class="row"><div class="k">\u0627\u0644\u0645\u0634\u063A\u0651\u0644</div><div class="v"><span class="redact">OceanBay Systems</span></div></div>
          <div class="row"><div class="k">\u0646\u0637\u0627\u0642 \u0627\u0644\u0627\u062E\u062A\u0631\u0627\u0642</div><div class="v"><span class="redact">\u0627\u0644\u0645\u062F\u064A\u0646\u0629 \u0628\u0627\u0644\u0643\u0627\u0645\u0644</span></div></div>
          <p class="quote">"\u0647\u0624\u0644\u0627\u0621 \u0644\u0627 \u064A\u0628\u0646\u0648\u0646 \u0645\u062F\u064A\u0646\u0629 \u0641\u062D\u0633\u0628\u060C \u0628\u0644 \u064A\u0634\u064A\u062F\u0648\u0646 \u0646\u0638\u0627\u0645\u0627\u064B \u0645\u063A\u0644\u0642\u0627\u064B \u062E\u0644\u0641 \u0647\u0630\u0647 \u0627\u0644\u0648\u0627\u062C\u0647\u0627\u062A.<br>\u0628\u062F\u0623\u062A \u0628\u062A\u0639\u0642\u0651\u0628 \u0627\u0644\u062E\u064A\u0637 \u0645\u0646 \u0641\u0646\u062F\u0642 \u0635\u063A\u064A\u0631 \u0639\u0644\u0649 \u0627\u0644\u0634\u0627\u0637\u0626\u060C \u0648\u0645\u0627 \u0627\u0643\u062A\u0634\u0641\u062A\u0647 \u064A\u062A\u062C\u0627\u0648\u0632 \u0634\u0631\u0643\u0629 \u0648\u0627\u062D\u062F\u0629 \u0628\u0643\u062B\u064A\u0631."</p>
        </div>
      </div>
      <div class="stage s-map hidden"></div>
      <div class="veil"></div>
      <div class="lower"><div class="idx"></div><div class="nm"></div><div class="lb"></div></div>
      <div class="scan hidden"></div>
      <div class="stamp-card hidden">
        <div class="mini"${deps.assets ? ` style="background-image:url('${deps.assets}vc-map.jpg')"` : ""}></div>
        <div class="ink">\u062A\u0645 \u062A\u062D\u062F\u064A\u062F \u0627\u0644\u0647\u062F\u0641<small>TARGET LOCKED</small></div>
      </div>
      <div class="grain"></div>
      <div class="stage s-end hidden">
        <div class="end">
          <h1 class="brand">RED<b>PROMPT</b></h1>
          <div class="tag">\u0627\u0644\u0645\u062F\u064A\u0646\u0629 \u0628\u0623\u0643\u0645\u0644\u0647\u0627 \u0647\u062F\u0641\u064C \u0648\u0627\u062D\u062F \u2014 \u0627\u0639\u062B\u0631 \u0639\u0644\u0649 \u0648\u064A\u0633\u0644\u0631</div>
        </div>
      </div>
      <div class="skip">\u0627\u0636\u063A\u0637 ESC \u0644\u0644\u062A\u062E\u0637\u0651\u064A</div>
    `;
      root.appendChild(wrap);
      document.body.appendChild(host);
      return wrap;
    };
    const q = (sel) => root.querySelector(sel);
    const show = (sel, on) => q(sel).classList.toggle("hidden", !on);
    const buildMap = (pts) => {
      const W = 820;
      const H = 450;
      const extras = deps.networkNodes ?? [];
      const allPts = [...pts.map((p) => p.pos), ...extras.map((n) => n.pos)];
      const xs = allPts.map((p) => p.x);
      const ys = allPts.map((p) => p.y);
      const minX = Math.min(...xs, -1050);
      const maxX = Math.max(...xs, 520);
      const minY = Math.min(...ys, -1500);
      const maxY = Math.max(...ys, 950);
      const px = (x) => 60 + (x - minX) / (maxX - minX || 1) * (W - 120);
      const py = (y) => H - 55 - (y - minY) / (maxY - minY || 1) * (H - 110);
      const side = Math.max(maxX - minX, maxY - minY) * 1.18;
      const scale = Math.min(W, H) / side;
      const midX = (Math.min(...xs) + Math.max(...xs)) / 2;
      const midY = (Math.min(...ys) + Math.max(...ys)) / 2;
      const real = {
        x: (x) => W / 2 + (x - midX) * scale,
        y: (y) => H / 2 - (y - midY) * scale
      };
      const toScreen = (p) => ({
        cx: deps.assets ? real.x(p.x) : px(p.x),
        cy: deps.assets ? real.y(p.y) : py(p.y)
      });
      const backdrop = deps.assets ? `<image href="${deps.assets}vc-map.jpg" x="${real.x(-2e3)}" y="${real.y(2e3)}" width="${4e3 * scale}" height="${4e3 * scale}" opacity=".45"/>` : "";
      const gridLines = [];
      for (let gx = 80; gx < W; gx += 80) {
        gridLines.push(`<line x1="${gx}" y1="0" x2="${gx}" y2="${H}" stroke="rgba(53,224,216,.08)" stroke-width="1"/>`);
      }
      for (let gy = 65; gy < H; gy += 65) {
        gridLines.push(`<line x1="0" y1="${gy}" x2="${W}" y2="${gy}" stroke="rgba(53,224,216,.08)" stroke-width="1"/>`);
      }
      const proj = pts.map((p) => ({ ...p, ...toScreen(p.pos) }));
      const meshProj = extras.map((n) => ({ ...n, ...toScreen(n.pos) }));
      const allNodes = [...proj.map((p) => ({ cx: p.cx, cy: p.cy })), ...meshProj.map((m) => ({ cx: m.cx, cy: m.cy }))];
      const meshLinks = [];
      for (let i = 0; i < allNodes.length; i++) {
        for (let j = i + 1; j < allNodes.length; j++) {
          const dx = allNodes[i].cx - allNodes[j].cx;
          const dy = allNodes[i].cy - allNodes[j].cy;
          const d = Math.hypot(dx, dy);
          if (d > 24 && d < 165) {
            meshLinks.push(`<line x1="${allNodes[i].cx.toFixed(0)}" y1="${allNodes[i].cy.toFixed(0)}" x2="${allNodes[j].cx.toFixed(0)}" y2="${allNodes[j].cy.toFixed(0)}" stroke="rgba(53,224,216,.18)" stroke-width="1" stroke-dasharray="3 4"/>`);
          }
        }
      }
      const coreNode = meshProj.find((n) => n.kind === "core");
      const lastWp = proj[proj.length - 1];
      const coreLink = coreNode && lastWp ? `<line x1="${lastWp.cx.toFixed(0)}" y1="${lastWp.cy.toFixed(0)}" x2="${coreNode.cx.toFixed(0)}" y2="${coreNode.cy.toFixed(0)}" stroke="#e5243b" stroke-width="1.6" stroke-dasharray="5 5" opacity=".75"/>` : "";
      const meshMarkup = meshProj.map((n) => {
        const isCore = n.kind === "core";
        const color = isCore ? "#e5243b" : "#35e0d8";
        return `
        <g class="mesh-node">
          ${isCore ? `<circle class="pulse-ring" cx="${n.cx.toFixed(0)}" cy="${n.cy.toFixed(0)}" r="16" fill="none" stroke="${color}" stroke-width="1.5"/>` : ""}
          <circle cx="${n.cx.toFixed(0)}" cy="${n.cy.toFixed(0)}" r="${isCore ? 5.5 : 3.2}" fill="${color}" opacity="${isCore ? 0.95 : 0.72}"/>
          <text x="${n.cx.toFixed(0)}" y="${(n.cy - (isCore ? 13 : 9)).toFixed(0)}" fill="${isCore ? "#ffb152" : "#89b7be"}" font-size="${isCore ? 11 : 9.5}" font-weight="${isCore ? 700 : 400}" text-anchor="middle">${n.name}</text>
        </g>`;
      }).join("");
      const line = proj.map((p, i) => `${i ? "L" : "M"}${p.cx.toFixed(0)},${p.cy.toFixed(0)}`).join(" ");
      const pins = proj.map((p, i) => `
        <g class="pin" data-i="${i}">
          <circle class="pulse-ring" cx="${p.cx.toFixed(0)}" cy="${p.cy.toFixed(0)}" r="16" fill="none" stroke="#35e0d8" stroke-width="1.4"/>
          <circle cx="${p.cx.toFixed(0)}" cy="${p.cy.toFixed(0)}" r="7" fill="#ffb152" stroke="#02060b" stroke-width="1.5"/>
          <text x="${p.cx.toFixed(0)}" y="${(p.cy + (i % 2 ? 28 : -20)).toFixed(0)}" fill="#e8fbff" font-size="12" font-weight="700" text-anchor="middle">0${i + 1} \xB7 ${p.name}</text>
        </g>`).join("");
      const totalNodes = proj.length + meshProj.length;
      const stage = q(".s-map");
      stage.innerHTML = `
      <div class="map">
        <div class="cap"><b>\u062E\u0631\u064A\u0637\u0629 \u0627\u0644\u0627\u062E\u062A\u0631\u0627\u0642 \u2014 \u0634\u0628\u0643\u0629 \u0641\u0627\u064A\u0633 \u0633\u064A\u062A\u064A</b><span>\u0643\u0644\u0651 \u0646\u0638\u0627\u0645\u064D \u0641\u064A \u0627\u0644\u0645\u062F\u064A\u0646\u0629 \u064A\u062B\u0642 \u0641\u064A \u0627\u0644\u0622\u062E\u0631... \u0648\u062A\u0644\u0643 \u0647\u064A \u0627\u0644\u062B\u063A\u0631\u0629 \u0627\u0644\u062A\u064A \u0633\u062A\u0641\u062A\u062D \u0627\u0644\u0637\u0631\u064A\u0642.</span></div>
        <div class="hud"><span>VICE CITY // MESH TOPOLOGY</span><span>ACTIVE NODES: ${totalNodes}</span></div>
        <svg viewBox="0 0 ${W} ${H}">
          <rect x="0" y="0" width="${W}" height="${H}" fill="rgba(3,10,16,.55)"/>
          ${backdrop}
          ${gridLines.join("")}
          ${meshLinks.join("")}
          ${coreLink}
          ${meshMarkup}
          <path d="${line}" class="thread" fill="none" stroke="#35e0d8" stroke-width="2.5" opacity=".9"/>
          ${pins}
        </svg>
      </div>`;
      return {
        thread: stage.querySelector(".thread"),
        pinEls: Array.from(stage.querySelectorAll(".pin")),
        meshEls: Array.from(stage.querySelectorAll(".mesh-node"))
      };
    };
    const run = async () => {
      const wrap = buildDom();
      onKey = (e) => {
        if (e.key !== "Escape")
          return;
        e.stopImmediatePropagation();
        requestSkip();
      };
      window.addEventListener("keydown", onKey, true);
      deps.engine.setCinematic(true);
      startPos = null;
      wrap.style.transition = "none";
      wrap.classList.add("show");
      q(".dim").style.transition = "none";
      q(".dim").style.opacity = "1";
      await beat(600);
      q(".dim").style.transition = "";
      startBed();
      if (!skipped) {
        const line = say("title");
        show(".s-title", true);
        const ps = Array.from(root.querySelectorAll(".s-title .lines p"));
        q(".city").animate([{ opacity: 0, transform: "scale(.92)" }, { opacity: 1, transform: "scale(1)" }], { duration: 1e3, fill: "forwards" });
        await beat(1500);
        const lineDelays = [3700, 4200, 800];
        for (let i = 0; i < ps.length; i++) {
          if (skipped)
            break;
          ps[i].animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { duration: 650, fill: "forwards" });
          await beat(lineDelays[i] ?? 1e3);
        }
        await until(line, 25e3, void 0);
        await beat(400);
        show(".s-title", false);
      }
      if (!skipped) {
        const line = say("file");
        show(".s-file", true);
        q(".file").animate([{ opacity: 0, transform: "translateY(18px) scale(.98)" }, { opacity: 1, transform: "none" }], { duration: 700, fill: "forwards" });
        const rows = Array.from(root.querySelectorAll(".file .row"));
        const quote = root.querySelector(".file .quote");
        rows.forEach((r, idx) => {
          r.style.opacity = "0";
          setTimeout(() => {
            if (!skipped)
              r.animate([{ opacity: 0, transform: "translateX(8px)" }, { opacity: 1, transform: "none" }], { duration: 450, fill: "forwards" });
          }, 700 + idx * 950);
        });
        if (quote) {
          quote.style.opacity = "0";
          setTimeout(() => {
            if (!skipped)
              quote.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 700, fill: "forwards" });
          }, 5600);
        }
        await Promise.all([beat(3600), until(line, 25e3, void 0)]);
        await beat(400);
        show(".s-file", false);
      }
      if (!skipped && deps.waypoints.length) {
        const line = say("map");
        show(".s-map", true);
        const { thread, pinEls, meshEls } = buildMap(deps.waypoints);
        const len = thread.getTotalLength ? thread.getTotalLength() : 600;
        thread.style.strokeDasharray = String(len);
        thread.style.strokeDashoffset = String(len);
        q(".s-map .map").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, fill: "forwards" });
        await beat(2200);
        if (!skipped && pinEls[0])
          pinEls[0].animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, fill: "forwards" });
        await beat(3400);
        meshEls.forEach((m, idx) => setTimeout(() => {
          if (!skipped)
            m.classList.add("on");
        }, idx * 420));
        await beat(6800);
        for (let i = 0; i < pinEls.length; i++) {
          if (skipped)
            break;
          if (i > 0)
            pinEls[i].animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, fill: "forwards" });
          thread.animate([
            { strokeDashoffset: String(len * (pinEls.length - i) / pinEls.length) },
            { strokeDashoffset: String(len * (pinEls.length - i - 1) / pinEls.length) }
          ], { duration: 900, fill: "forwards" });
          await beat(1350);
        }
        await until(line, 25e3, void 0);
        await beat(500);
      }
      let inControl = true;
      if (!skipped && deps.awaitControl)
        inControl = await until(deps.awaitControl(), 9e4, false);
      show(".s-map", false);
      if (!skipped)
        await flyby(inControl);
      if (!skipped) {
        q(".veil").style.opacity = "1";
        await beat(500);
        wrap.classList.remove("cine");
        q(".scan").classList.add("hidden");
        q(".lower").classList.remove("on");
        show(".s-end", true);
        sfx("hit", 0.8);
        const line = say("end");
        q(".end").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, fill: "forwards" });
        q(".veil").style.opacity = "0";
        await Promise.all([beat(2600), until(line, 25e3, void 0)]);
        await beat(600);
      }
    };
    const flyby = async (inControl) => {
      const wrap = q(".wrap");
      const lower = q(".lower");
      const live = inControl && deps.engine.ready() && deps.waypoints.length > 0;
      if (live)
        startPos = deps.engine.readPosition();
      wrap.classList.add("cine");
      sfx("riser", 0.55);
      q(".scan").classList.remove("hidden");
      if (live)
        q(".dim").style.opacity = ".15";
      await beat(500);
      for (let i = 0; i < deps.waypoints.length; i++) {
        if (skipped)
          break;
        const wp = deps.waypoints[i];
        q(".veil").style.opacity = "1";
        sfx("whoosh", 0.5);
        await beat(460);
        if (skipped)
          break;
        const stopPin = live ? safeStartPin(wp.pos, wp.view) : null;
        try {
          await beat(wp.streamMs ?? 1400);
          if (!skipped) {
            q(".lower .idx").textContent = `0${i + 1} / 0${deps.waypoints.length}`;
            q(".lower .nm").textContent = wp.name.toUpperCase();
            q(".lower .lb").textContent = wp.label;
            q(".veil").style.opacity = "0";
            lower.classList.add("on");
            const line = say(wp.id);
            await beat(700);
            if (!skipped)
              stamp(i);
            await Promise.all([beat(3200), until(line, 12e3, void 0)]);
            lower.classList.remove("on");
            q(".stamp-card").classList.add("hidden");
            await beat(260);
          }
        } finally {
          stopPin?.();
        }
      }
      if (live) {
        q(".dim").style.opacity = "1";
        if (startPos)
          void deps.engine.teleportHold(startPos, 2500);
      }
    };
    const safeStartPin = (pos, view) => {
      try {
        return deps.engine.startPin(pos, view);
      } catch {
        return null;
      }
    };
    const cleanup = async () => {
      try {
        if (startPos && (startPos.x !== 0 || startPos.y !== 0)) {
          await deps.engine.teleportHold(startPos, 2500);
        }
      } catch {
      }
      deps.engine.setCinematic(false);
      if (onKey)
        window.removeEventListener("keydown", onKey, true);
      hush();
      if (host) {
        host.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: "forwards" });
        await sleep(420);
        host.remove();
      }
      host = null;
      root = null;
      playing = false;
    };
    return {
      isPlaying: () => playing,
      skip: requestSkip,
      async play() {
        if (playing)
          return;
        playing = true;
        skipped = false;
        try {
          await run();
        } catch {
        } finally {
          await cleanup();
        }
      }
    };
  }

  // redprompt/packages/bridge/addresses.json
  var addresses_default = {
    engine: "vc-sky-en-v6",
    addresses: {
      money: {
        address: "0x361c50",
        type: "i32"
      },
      pedPtr: {
        address: "0x361bb0",
        type: "i32",
        note: "0x361c50 - 0xA0"
      },
      health: {
        base: "pedPtr",
        offset: "0x350",
        type: "f32"
      },
      position: {
        base: "pedPtr",
        offsets: {
          x: "0x34",
          y: "0x38",
          z: "0x3C"
        },
        type: "f32"
      },
      frontend: {
        gameState: "0x4D7160",
        shutDownRequested: "0x2E7D01",
        gameNotLoaded: "0x2E7D48",
        stateFrontend: 1,
        statePlaying: 2,
        note: "gGameState (this port: 1 = menu, 2 = playing) and FrontEndMenuManager (base 0x2E7CF0): m_bShutDownFrontEndRequested +0x11, m_bGameNotLoaded +0x58. Writing shutDownRequested=1 on the start menu is what New Game does (reVC Frontend.cpp DoSettingsBeforeStartingAGame)."
      },
      cheatString: {
        address: "0x2EF2D0",
        length: 30,
        type: "char[30]",
        note: "CPad::KeyBoardCheatString (reVC src/core/Pad.cpp); newest key at index 0"
      }
    },
    cheats: {
      clearWanted: "LEAVEMEALONE",
      raiseWanted: "YOUWONTTAKEMEALIVE",
      weapons: {
        tier1: "THUGSTOOLS",
        tier2: "PROFESSIONALTOOLS",
        tier3: "NUTTERTOOLS"
      },
      vehicles: {
        sabreturbo: "GETTHEREFAST",
        bloodring: "GETTHEREQUICKLY",
        hotring: "GETTHEREVERYFASTINDEED",
        rhino: "PANZER"
      }
    }
  };

  // redprompt/client/redprompt-client.ts
  var INTRO_ASSETS = new URL("intro/", document.currentScript?.src ?? document.baseURI).href;
  var WORLD_SAVE_ASSETS = new URL("saves/", document.currentScript?.src ?? document.baseURI).href;
  function resolveConfig() {
    const loc = window.location;
    const cfg = window.REDPROMPT_CONFIG ?? {};
    const coreBaseUrl = cfg.coreBaseUrl ?? `${loc.protocol}//${loc.host}`;
    const wsProto = loc.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = cfg.wsUrl ?? `${wsProto}//${new URL(coreBaseUrl).host}/ws`;
    return { coreBaseUrl, wsUrl };
  }
  function wasmHeaps() {
    if (window.Module?.HEAP32) return window.Module;
    const g = globalThis;
    return g.HEAP32 ? { HEAP32: g.HEAP32, HEAPF32: g.HEAPF32, HEAPU8: g.HEAPU8 } : void 0;
  }
  function installCheatGuard(addresses) {
    let allowed = 0;
    const cs = addresses.cheatString;
    const clear = () => {
      const heap = wasmHeaps()?.HEAPU8;
      if (cs && heap && cs.addr + cs.length <= heap.length) heap.fill(0, cs.addr, cs.addr + cs.length);
    };
    window.addEventListener("keydown", () => {
      if (!allowed) clear();
    }, { capture: true });
    return {
      async allow(fn) {
        allowed++;
        try {
          clear();
          fn();
          await new Promise((r) => setTimeout(r, 150));
        } finally {
          allowed--;
        }
      }
    };
  }
  function makeCheatAdapter(guard) {
    const typeKeys = (code) => {
      for (const raw of code.toUpperCase()) {
        const init = { key: raw.toLowerCase(), code: `Key${raw}`, keyCode: raw.charCodeAt(0), which: raw.charCodeAt(0), bubbles: true };
        window.dispatchEvent(new KeyboardEvent("keydown", init));
        window.dispatchEvent(new KeyboardEvent("keyup", init));
      }
    };
    return {
      async typeCheat(code) {
        await guard.allow(() => typeKeys(code));
      }
    };
  }
  var WsBridgeTransport = class {
    constructor(url, onInbound, onOpen) {
      this.url = url;
      this.onInbound = onInbound;
      this.onOpen = onOpen;
      __publicField(this, "ws", null);
      __publicField(this, "queue", []);
      __publicField(this, "closed", false);
      /** While true, position telemetry is dropped so the new-game spawn point cannot overwrite the resume point. */
      __publicField(this, "holdTelemetry", false);
      /**
       * While true, the cold-open cinematic is driving the ped, so its montage positions must NOT reach
       * Core (otherwise last_position becomes a locked mainland zone and the next resume drops the player
       * there). Separate from holdTelemetry so setupResume's release() cannot lift the cinematic's hold.
       */
      __publicField(this, "cinematicActive", false);
      /** Set by demo helpers (e.g. tpToLab) so setupResume does not pull the player back after a deliberate jump. */
      __publicField(this, "resumeCancelled", false);
    }
    connect() {
      this.ws = new WebSocket(this.url);
      this.ws.addEventListener("open", () => {
        for (const m of this.queue.splice(0)) this.ws.send(JSON.stringify(m));
        this.onOpen?.();
      });
      this.ws.addEventListener("message", (ev) => {
        try {
          this.onInbound(JSON.parse(String(ev.data)));
        } catch {
        }
      });
      this.ws.addEventListener("close", () => {
        if (!this.closed) setTimeout(() => this.connect(), 2e3);
      });
      this.ws.addEventListener("error", () => this.ws?.close());
    }
    send(message) {
      if ((this.holdTelemetry || this.cinematicActive) && message.type === "telemetry.position") return;
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify(message));
      } else {
        this.queue.push(message);
        if (this.queue.length > 50) this.queue.shift();
      }
    }
    close() {
      this.closed = true;
      this.ws?.close();
    }
  };
  function mountLaptop(api, labProtocol) {
    registerOverlayElement();
    let el = document.querySelector("redprompt-laptop");
    if (!el) {
      el = document.createElement("redprompt-laptop");
      document.body.appendChild(el);
    }
    el.configure({
      api,
      labProtocol,
      onOpenLabUrl: (url) => window.open(url, "_blank", "noopener")
    });
    return el;
  }
  async function pressHeld(key, code, keyCode, ms = 800) {
    const init = { key, code, keyCode, which: keyCode, bubbles: true, cancelable: true };
    window.dispatchEvent(new KeyboardEvent("keydown", init));
    await sleep2(ms);
    window.dispatchEvent(new KeyboardEvent("keyup", init));
    await sleep2(350);
  }
  var pressEnter = () => pressHeld("Enter", "Enter", 13, 900);
  var pressDown = () => pressHeld("ArrowDown", "ArrowDown", 40, 600);
  var WORLD_SAVE_SLOT = 8;
  var SAVE_IDBFS = { dir: "/vc-assets/local/userfiles", version: 21, store: "FILE_DATA" };
  async function installWorldSave(url, slot) {
    const bytes = new Uint8Array(await (await fetch(url)).arrayBuffer());
    const key = `${SAVE_IDBFS.dir}/GTAVCsf${slot}.b`;
    const db = await new Promise((resolve2, reject) => {
      const req = indexedDB.open(SAVE_IDBFS.dir, SAVE_IDBFS.version);
      req.onupgradeneeded = (e) => {
        const target = req.result;
        const tx = e.target.transaction;
        const store = target.objectStoreNames.contains(SAVE_IDBFS.store) ? tx.objectStore(SAVE_IDBFS.store) : target.createObjectStore(SAVE_IDBFS.store);
        if (!store.indexNames.contains("timestamp")) store.createIndex("timestamp", "timestamp", { unique: false });
      };
      req.onsuccess = () => resolve2(req.result);
      req.onerror = () => reject(req.error);
      req.onblocked = () => reject(new Error("world-save IDBFS open blocked"));
    });
    await new Promise((resolve2, reject) => {
      const tx = db.transaction(SAVE_IDBFS.store, "readwrite");
      tx.objectStore(SAVE_IDBFS.store).put({ timestamp: /* @__PURE__ */ new Date(), mode: 33206, contents: bytes }, key);
      tx.oncomplete = () => resolve2();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  }
  function triggerWorldLoad() {
    sessionStorage.setItem("rp-load-world-slot", String(WORLD_SAVE_SLOT));
    const url = new URL(window.location.href);
    url.searchParams.set("menu", "1");
    url.searchParams.set("fresh", "1");
    window.location.href = url.toString();
  }
  function setupAutoLoadGame(memory, addresses, slot) {
    const fe = addresses.frontend;
    if (!fe) return;
    let started = false;
    const timer = setInterval(() => {
      if (started) return;
      const heaps = wasmHeaps();
      if (!memory.isReady() || !heaps?.HEAPU8) return;
      if (memory.readI32(fe.gameState) !== fe.stateFrontend || heaps.HEAPU8[fe.gameNotLoaded] !== 1) return;
      started = true;
      clearInterval(timer);
      void (async () => {
        await sleep2(600);
        await pressEnter();
        await pressDown();
        await pressEnter();
        for (let i = 1; i < slot; i++) await pressDown();
        await pressEnter();
        await pressDown();
        await pressEnter();
      })();
    }, 250);
  }
  function setupAutoStart(memory, addresses) {
    const fe = addresses.frontend;
    if (!fe || new URLSearchParams(window.location.search).has("menu")) return;
    const started = Date.now();
    const timer = setInterval(() => {
      if (Date.now() - started > 10 * 6e4) return clearInterval(timer);
      const heaps = wasmHeaps();
      if (!memory.isReady() || !heaps?.HEAPU8) return;
      const state = memory.readI32(fe.gameState);
      if (state === fe.statePlaying) {
        heaps.HEAPU8[fe.shutDownRequested] = 0;
        return clearInterval(timer);
      }
      if (state === fe.stateFrontend && heaps.HEAPU8[fe.gameNotLoaded] === 1) {
        heaps.HEAPU8[fe.shutDownRequested] = 1;
      }
    }, 250);
  }
  function setupArrowMovement() {
    const map2 = {
      ArrowUp: { key: "w", code: "KeyW", keyCode: 87 },
      ArrowDown: { key: "s", code: "KeyS", keyCode: 83 },
      ArrowLeft: { key: "a", code: "KeyA", keyCode: 65 },
      ArrowRight: { key: "d", code: "KeyD", keyCode: 68 }
    };
    const forward = (e) => {
      const m = map2[e.code];
      if (!m || !e.isTrusted) return;
      const t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      (t ?? window).dispatchEvent(
        new KeyboardEvent(e.type, { ...m, which: m.keyCode, repeat: e.repeat, bubbles: true, cancelable: true })
      );
    };
    window.addEventListener("keydown", forward, true);
    window.addEventListener("keyup", forward, true);
    window.addEventListener("blur", () => {
      for (const m of Object.values(map2)) {
        (document.activeElement ?? document.body).dispatchEvent(new KeyboardEvent("keyup", { ...m, which: m.keyCode, bubbles: true }));
      }
    });
  }
  var sleep2 = (ms) => new Promise((r) => setTimeout(r, ms));
  var dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  var CAMERA = { alpha: 3007896, beta: [3007884, 3007912] };
  var PED_VELOCITY = [112, 116, 120];
  function makeEngine(memory, addresses, transport) {
    const o = addresses.posOffsets;
    const readPed = () => {
      if (!memory.isReady()) return null;
      const ptr = memory.readI32(addresses.pedPtrAddr);
      if (ptr <= 0) return null;
      return {
        ptr,
        pos: { x: memory.readF32(ptr + o.x), y: memory.readF32(ptr + o.y), z: memory.readF32(ptr + o.z) },
        health: memory.readF32(ptr + addresses.healthOffset)
      };
    };
    const isPlaying = () => {
      const fe = addresses.frontend;
      return !!fe && memory.isReady() && memory.readI32(fe.gameState) === fe.statePlaying;
    };
    const ready = () => {
      const p = readPed();
      return isPlaying() && !!p && p.health > 0 && (p.pos.x !== 0 || p.pos.y !== 0);
    };
    const readPosition = () => readPed()?.pos ?? null;
    let keepHealth = 0;
    const writeSpot = (spot) => {
      const ped = readPed();
      if (ped) {
        if (keepHealth > 0) memory.writeF32(ped.ptr + addresses.healthOffset, keepHealth);
        memory.writeF32(ped.ptr + o.x, spot.x);
        memory.writeF32(ped.ptr + o.y, spot.y);
        memory.writeF32(ped.ptr + o.z, spot.z);
        for (const vOff of PED_VELOCITY) memory.writeF32(ped.ptr + vOff, 0);
        for (const off of PED_VELOCITY) memory.writeF32(ped.ptr + off, 0);
      }
    };
    const teleportHold = async (pos, ms) => {
      const spot = { x: pos.x, y: pos.y, z: pos.z + 0.5 };
      const until = Date.now() + ms;
      while (Date.now() < until) {
        writeSpot(spot);
        await sleep2(50);
      }
    };
    let keepCamera = null;
    const writeCamera = (alpha, beta) => {
      memory.writeF32(CAMERA.alpha, alpha);
      for (const a of CAMERA.beta) memory.writeF32(a, beta);
    };
    const startPin = (pos, view) => {
      const spot = { x: pos.x, y: pos.y, z: pos.z };
      let frame = () => writeSpot(spot);
      if (view) {
        keepCamera ?? (keepCamera = { alpha: memory.readF32(CAMERA.alpha), beta: memory.readF32(CAMERA.beta[1]) });
        const normalize = (a) => {
          let x = a;
          while (x > Math.PI) x -= 2 * Math.PI;
          while (x < -Math.PI) x += 2 * Math.PI;
          return x;
        };
        const baseBeta = normalize(Math.atan2(view.look.y - pos.y, view.look.x - pos.x) + Math.PI);
        const sweepYaw = view.sweep?.yaw ?? 0;
        const sweepPitch = view.sweep?.pitch ?? 0;
        const sweepMs = Math.max(1e3, view.sweep?.durationMs ?? 4200);
        const startedAt = Date.now();
        frame = () => {
          writeSpot(spot);
          const t = Math.min(1, (Date.now() - startedAt) / sweepMs);
          const ease = 0.5 - 0.5 * Math.cos(Math.PI * t);
          const beta = normalize(baseBeta + sweepYaw * (ease - 0.5));
          const alpha = view.pitch + sweepPitch * ease;
          writeCamera(alpha, beta);
        };
      }
      let live = true;
      const loop = () => {
        if (!live) return;
        frame();
        requestAnimationFrame(loop);
      };
      loop();
      return () => {
        live = false;
      };
    };
    const waitSettled = async (deadline) => {
      let last = null;
      let stableSince = 0;
      while (Date.now() < deadline) {
        const ped = readPed();
        if (ped && ped.health > 0 && (ped.pos.x !== 0 || ped.pos.y !== 0)) {
          if (last && dist(last, ped.pos) < 0.5) {
            if (!stableSince) stableSince = Date.now();
            if (Date.now() - stableSince > 2e3) return ped.pos;
          } else {
            stableSince = 0;
          }
          last = ped.pos;
        }
        await sleep2(250);
      }
      return null;
    };
    const setCinematic = (active) => {
      const ped = readPed();
      if (!active && keepCamera) {
        writeCamera(keepCamera.alpha, keepCamera.beta);
        keepCamera = null;
      }
      if (!active && ped && keepHealth > 0) memory.writeF32(ped.ptr + addresses.healthOffset, keepHealth);
      keepHealth = active ? ped && ped.health > 0 ? ped.health : 100 : 0;
      transport.cinematicActive = active;
    };
    const freezeMomentarily = async (ms) => {
      const until = Date.now() + ms;
      while (Date.now() < until) {
        const ped = readPed();
        if (ped) {
          for (const off of PED_VELOCITY) memory.writeF32(ped.ptr + off, 0);
        }
        await sleep2(40);
      }
    };
    return { readPed, isPlaying, ready, readPosition, teleportHold, startPin, waitSettled, setCinematic, freezeMomentarily };
  }
  var NEW_GAME_SPAWN = { x: 136.5, y: -817.3, z: 10.45 };
  async function skipGameIntro(engine, timeoutMs = 5 * 6e4) {
    const space = { key: " ", code: "Space", keyCode: 32, which: 32, bubbles: true };
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      const before = engine.readPosition();
      const nearCar = !!before && dist(before, NEW_GAME_SPAWN) < 8;
      let rise = 0;
      window.dispatchEvent(new KeyboardEvent("keydown", space));
      for (let i = 0; i < 25; i++) {
        await sleep2(100);
        if (i === 9) window.dispatchEvent(new KeyboardEvent("keyup", space));
        const p = engine.readPosition();
        if (before && p) rise = Math.max(rise, p.z - before.z);
      }
      if (nearCar && rise > 0.25) return true;
    }
    return false;
  }
  function muteGame() {
    let saved = null;
    const apply = () => {
      const g = globalThis.AL?.currentCtx?.gain?.gain;
      if (!g) return;
      saved ?? (saved = g.value);
      g.value = 0;
    };
    apply();
    const timer = setInterval(apply, 100);
    return () => {
      clearInterval(timer);
      const g = globalThis.AL?.currentCtx?.gain?.gain;
      if (g && saved !== null) g.value = saved;
    };
  }
  function setupResume(coreBaseUrl, engine, transport, notify, introFinished) {
    if (new URLSearchParams(window.location.search).has("fresh")) {
      notify("Fresh start: not resuming your last position");
      return;
    }
    transport.holdTelemetry = true;
    const release = (msg) => {
      transport.holdTelemetry = false;
      if (msg) notify(msg);
    };
    const fetchTarget = async () => {
      try {
        const res = await fetch(`${coreBaseUrl}/api/me/resume`, { credentials: "include" });
        if (!res.ok) return void 0;
        const body = await res.json();
        return body.position;
      } catch {
        return void 0;
      }
    };
    void (async () => {
      let target;
      while ((target = await fetchTarget()) === void 0) {
        await sleep2(3e3);
      }
      if (!target || target.x === 0 && target.y === 0) return release();
      const dest = { x: target.x, y: target.y, z: target.z };
      await introFinished;
      if (transport.resumeCancelled) return release();
      const watchUntil = Date.now() + 15 * 6e4;
      const first = await engine.waitSettled(watchUntil);
      if (!first || transport.resumeCancelled) return release();
      if (dist(first, dest) >= 5) await engine.teleportHold(dest, 3e3);
      let announced = false;
      let prev = engine.readPed()?.pos ?? null;
      while (Date.now() < watchUntil) {
        await sleep2(250);
        if (transport.resumeCancelled) return release();
        if (transport.cinematicActive) {
          prev = engine.readPed()?.pos ?? null;
          continue;
        }
        const ped = engine.readPed();
        if (!ped) continue;
        const jumped = prev !== null && dist(prev, ped.pos) > 50;
        prev = ped.pos;
        if (jumped) {
          const settled = await engine.waitSettled(watchUntil);
          if (!settled) break;
          if (dist(settled, dest) >= 5) await engine.teleportHold(dest, 3e3);
          prev = engine.readPed()?.pos ?? null;
          continue;
        }
        const away = dist(ped.pos, dest);
        if (!announced && away < 30) {
          notify("Back where you left off");
          announced = true;
        }
        if (away > 15) return release(announced ? void 0 : "Could not restore your last position");
      }
      release();
    })();
  }
  var LAB_LOCATIONS = {
    "ocean-view-hotel": { num: "01", title: "Ocean View Hotel", pos: { x: 238, y: -1276, z: 11 }, approach: 28, trigger: 9 },
    "beach-scooter-rental": { num: "02", title: "Beach Scooter Rental", pos: { x: 214.7, y: -1329.5, z: 11.2 }, approach: 28, trigger: 9 },
    "washington-beach-store": { num: "03", title: "Washington Beach Store", pos: { x: 116.9, y: -934.4, z: 11.7 }, approach: 28, trigger: 9 },
    "lifeguard-hq": { num: "04", title: "Lifeguard HQ", pos: { x: 150.1, y: -1511.8, z: 10 }, approach: 28, trigger: 9 },
    "pole-position": { num: "05", title: "Pole Position Club", pos: { x: 96.8, y: -1470.6, z: 11.2 }, approach: 28, trigger: 9 },
    "vice-tourism": { num: "06", title: "Vice City Tourism Board", pos: { x: 483.6, y: -436, z: 11.5 }, approach: 28, trigger: 9 },
    "beach-camera-archive": { num: "07", title: "Beach Camera Archive", pos: { x: 417.6, y: 981.7, z: 14 }, approach: 28, trigger: 9 },
    "pizza-stack": { num: "08", title: "Pizza Stack Online", pos: { x: 99.8, y: -991.3, z: 11.5 }, approach: 28, trigger: 9 },
    "vice-surf": { num: "09", title: "Vice Surf Store", pos: { x: 382.8, y: 207.6, z: 12.3 }, approach: 28, trigger: 9 },
    "beach-blog": { num: "10", title: "Beach Blog & Comments", pos: { x: 466, y: 292.9, z: 12.2 }, approach: 28, trigger: 9 },
    "ai-gatekeeper": { num: "11", title: "WARDEN AI Gatekeeper", pos: { x: -181.5, y: -472.8, z: 11.4 }, approach: 30, trigger: 9 },
    "starfish-gate": { num: "12", title: "Starfish Bridge Control", pos: { x: -372.6, y: -463.3, z: 11.3 }, approach: 30, trigger: 9 },
    "vcpd-records": { num: "13", title: "VCPD Records Portal", pos: { x: 390.5, y: -474.4, z: 10.7 }, approach: 28, trigger: 9 },
    "malibu-sso": { num: "14", title: "Malibu Club SSO", pos: { x: 477, y: -65.5, z: 11.5 }, approach: 28, trigger: 9 },
    "kaufman-cabs": { num: "15", title: "Kaufman Cabs Dispatch", pos: { x: -1010.4, y: 199.1, z: 11.4 }, approach: 28, trigger: 9 },
    "vcpr-radio": { num: "16", title: "VCPR Radio API", pos: { x: -871.1, y: 744.2, z: 12.9 }, approach: 28, trigger: 9 },
    "interglobal-pipeline": { num: "17", title: "InterGlobal Pipeline", pos: { x: -37.7, y: 918.6, z: 11.5 }, approach: 30, trigger: 9 },
    "vcpd-dispatch": { num: "18", title: "VCPD Dispatch Channel", pos: { x: -637.3, y: 834.3, z: 12.4 }, approach: 28, trigger: 9 },
    "ai-bank-assistant": { num: "19", title: "Vice City Bank AI", pos: { x: -899, y: -336, z: 11.2 }, approach: 30, trigger: 9 },
    "cherry-popper-freight": { num: "20", title: "Cherry Popper Freight", pos: { x: -880.6, y: -575.7, z: 11.3 }, approach: 30, trigger: 9 },
    "boatyard-logistics": { num: "21", title: "Boatyard Logistics", pos: { x: -627.9, y: -1488.7, z: 11 }, approach: 30, trigger: 9 },
    "customs-clearance": { num: "22", title: "Customs Clearance", pos: { x: -833, y: -1484.4, z: 12.9 }, approach: 30, trigger: 9 },
    "print-works": { num: "23", title: "Print Works", pos: { x: -1059.6, y: -261.6, z: 11.4 }, approach: 30, trigger: 9 },
    "sunshine-autos-auction": { num: "24", title: "Sunshine Autos Auction", pos: { x: -975.5, y: -841.8, z: 8.2 }, approach: 30, trigger: 9 },
    "core-memory": { num: "25", title: "Smart City Core (AI-3)", pos: { x: -567.8, y: 794.7, z: 11.5 }, approach: 32, trigger: 9 }
  };
  function createVeil() {
    const el = document.createElement("div");
    el.style.cssText = [
      "position:fixed",
      "inset:0",
      "z-index:2147483000",
      "background:radial-gradient(circle at center,rgba(12,18,28,.96) 0%,#06090f 80%)",
      "display:flex",
      "flex-direction:column",
      "align-items:center",
      "justify-content:center",
      "gap:14px",
      "font-family:'SF Mono',ui-monospace,Menlo,Consolas,monospace",
      "color:#35e0d0",
      "opacity:0",
      "pointer-events:none",
      "transition:opacity .28s ease"
    ].join(";");
    const scan = document.createElement("div");
    scan.style.cssText = "position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(53,224,208,.04) 0 1px,transparent 1px 3px);";
    const label = document.createElement("div");
    label.style.cssText = "font-size:15px;letter-spacing:.22em;color:#ffb740;text-shadow:0 0 16px rgba(255,183,64,.55);z-index:1;";
    const sub = document.createElement("div");
    sub.style.cssText = "font-size:12px;letter-spacing:.14em;color:#35e0d0;opacity:.85;z-index:1;";
    const barWrap = document.createElement("div");
    barWrap.style.cssText = "width:280px;height:4px;background:rgba(53,224,208,.15);border:1px solid rgba(53,224,208,.4);overflow:hidden;z-index:1;";
    const bar = document.createElement("div");
    bar.style.cssText = "width:0%;height:100%;background:linear-gradient(90deg,#ffb740,#35e0d0);transition:width .55s cubic-bezier(.22,1,.36,1);";
    barWrap.appendChild(bar);
    el.append(scan, label, sub, barWrap);
    document.body.appendChild(el);
    return {
      show: async (num, title) => {
        label.textContent = `BREACHING NODE // LAB ${num}`;
        sub.textContent = title.toUpperCase();
        bar.style.transition = "none";
        bar.style.width = "0%";
        el.style.opacity = "1";
        await sleep2(60);
        bar.style.transition = "width .55s cubic-bezier(.22,1,.36,1)";
        bar.style.width = "100%";
        await sleep2(620);
      },
      hide: async () => {
        el.style.opacity = "0";
        await sleep2(260);
      }
    };
  }
  function createLabBanner() {
    if (!document.getElementById("rp-banner-styles")) {
      const st = document.createElement("style");
      st.id = "rp-banner-styles";
      st.textContent = `
      @keyframes rp-lab-pulse {
        0%, 100% { box-shadow: 0 0 0 0 rgba(255,183,64,.55); transform: scale(1); }
        50%      { box-shadow: 0 0 14px 3px rgba(255,71,87,.55); transform: scale(1.04); }
      }
      @keyframes rp-teal-pulse {
        0%, 100% { box-shadow: 0 0 0 0 rgba(53,224,208,.4); }
        50%      { box-shadow: 0 0 12px 2px rgba(53,224,208,.45); }
      }
    `;
      document.head.appendChild(st);
    }
    const el = document.createElement("div");
    el.style.cssText = [
      "position:fixed",
      "top:12%",
      "left:50%",
      "transform:translateX(-50%)",
      "z-index:2147482000",
      "display:flex",
      "align-items:center",
      "gap:12px",
      "font-family:'Segoe UI',Tahoma,'SF Mono',ui-monospace,monospace",
      "background:rgba(6,9,15,.88)",
      "padding:10px 20px",
      "border-radius:4px",
      "font-size:13px",
      "opacity:0",
      "transition:opacity .25s ease",
      "pointer-events:none",
      "backdrop-filter:blur(4px)",
      "max-width:90vw"
    ].join(";");
    const badge = document.createElement("span");
    badge.style.cssText = "font-family:ui-monospace,Consolas,monospace;font-weight:700;font-size:12px;letter-spacing:.12em;padding:4px 9px;border-radius:3px;";
    const msg = document.createElement("span");
    msg.style.cssText = "letter-spacing:.03em;direction:rtl;unicode-bidi:plaintext;";
    el.append(badge, msg);
    document.body.appendChild(el);
    let shown = false;
    return {
      show: (loc, status) => {
        badge.textContent = `LAB ${loc.num}`;
        if (status === "locked") {
          el.style.border = "1px solid rgba(255,71,87,.35)";
          el.style.color = "rgba(255,255,255,.55)";
          badge.style.background = "rgba(255,71,87,.16)";
          badge.style.color = "#ff4757";
          badge.style.border = "1px solid rgba(255,71,87,.4)";
          badge.style.animation = "none";
          msg.textContent = `\u{1F512} \u0639\u0642\u062F\u0629 \u0645\u0642\u0641\u0648\u0644\u0629 \u2014 ${loc.title} (\u0623\u0643\u0645\u0644 \u0627\u0644\u0645\u0647\u0645\u0629 \u0627\u0644\u0633\u0627\u0628\u0642\u0629 \u0623\u0648\u0644\u0627\u064B)`;
        } else if (status === "completed") {
          el.style.border = "1px solid rgba(53,224,208,.7)";
          el.style.color = "#35e0d0";
          badge.style.background = "rgba(53,224,208,.16)";
          badge.style.color = "#35e0d0";
          badge.style.border = "1px solid #35e0d0";
          badge.style.animation = "rp-teal-pulse 2.2s infinite";
          msg.textContent = `\u2713 \u062A\u0645 \u0627\u062E\u062A\u0631\u0627\u0642 \u0627\u0644\u0639\u0642\u062F\u0629 \u2014 ${loc.title} (\u0627\u0642\u062A\u0631\u0628 \u0644\u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0641\u062A\u062D)`;
        } else {
          el.style.border = "1px solid #ffb740";
          el.style.color = "#ffb740";
          badge.style.background = "rgba(255,71,87,.22)";
          badge.style.color = "#ffb740";
          badge.style.border = "1px solid #ff4757";
          badge.style.animation = "rp-lab-pulse 1.35s infinite";
          msg.textContent = `\u26A0 \u063A\u064A\u0631 \u0645\u0635\u0631\u062D \u0644\u0643 \u2014 ${loc.title} (\u0627\u0642\u062A\u0631\u0628 \u0644\u0644\u0627\u0642\u062A\u062D\u0627\u0645)`;
        }
        if (!shown) {
          shown = true;
          requestAnimationFrame(() => el.style.opacity = "1");
        }
      },
      hide: () => {
        shown = false;
        el.style.opacity = "0";
      }
    };
  }
  var DROP_OFF_LOCATION = {
    num: "DROP",
    title: "\u0646\u0642\u0637\u0629 \u062A\u0633\u0644\u064A\u0645 \u0627\u0644\u0641\u0644\u0627\u062C \u2014 Whistler Dead-Drop",
    pos: { x: 245, y: -1245, z: 11 },
    approach: 22,
    trigger: 7
  };
  function setupLabProximity(engine, laptop, api) {
    const veil = createVeil();
    const banner = createLabBanner();
    const armed = /* @__PURE__ */ new Set([...Object.keys(LAB_LOCATIONS), "__dropoff__"]);
    const statusMap = /* @__PURE__ */ new Map();
    let breaching = false;
    const refreshStatuses = async () => {
      try {
        const levels = await api.listLevels();
        for (const lv of levels) statusMap.set(lv.id, lv.status);
      } catch {
      }
    };
    void refreshStatuses();
    setInterval(() => {
      void refreshStatuses();
    }, 6e3);
    const getStatus = (labId) => {
      const s = statusMap.get(labId);
      if (s) return s;
      return labId === "ocean-view-hotel" ? "unlocked" : "locked";
    };
    setInterval(() => {
      if (laptop.isBreaching() || laptop.isOpen()) {
        banner.hide();
        return;
      }
      if (breaching || !engine.isPlaying()) return;
      const pos = engine.readPosition();
      if (!pos) return;
      const dropDist = dist(pos, DROP_OFF_LOCATION.pos);
      if (dropDist > DROP_OFF_LOCATION.approach) {
        armed.add("__dropoff__");
      }
      let nearest = null;
      for (const [labId, loc] of Object.entries(LAB_LOCATIONS)) {
        const st = getStatus(labId);
        if (st === "locked") continue;
        const d = dist(pos, loc.pos);
        if (d > loc.approach) {
          armed.add(labId);
          continue;
        }
        if (!nearest || d < nearest.d) {
          nearest = { id: labId, loc, d, status: st };
        }
      }
      if (dropDist <= DROP_OFF_LOCATION.approach && (!nearest || dropDist < nearest.d)) {
        nearest = { id: "__dropoff__", loc: DROP_OFF_LOCATION, d: dropDist, status: "unlocked", isDropOff: true };
      }
      if (!nearest) {
        banner.hide();
        return;
      }
      banner.show(nearest.loc, nearest.status);
      if (nearest.status !== "locked" && nearest.d <= nearest.loc.trigger && armed.has(nearest.id)) {
        armed.delete(nearest.id);
        breaching = true;
        const { id, loc, isDropOff } = nearest;
        void (async () => {
          try {
            await Promise.all([engine.freezeMomentarily(700), veil.show(loc.num, loc.title)]);
            banner.hide();
            if (isDropOff) {
              await laptop.openDropOff();
            } else {
              await laptop.breachLab(id);
            }
          } catch (err) {
            console.error("RedPrompt breach/dropoff failed:", err);
            laptop.notify(err instanceof Error ? err.message : "Failed to open terminal");
          } finally {
            await veil.hide();
            breaching = false;
            void refreshStatuses();
          }
        })();
      }
    }, 400);
    return { refreshStatuses, getStatus };
  }
  function setupNavCompass(engine, memory, laptop, transport, getStatus) {
    const wrap = document.createElement("div");
    wrap.id = "rp-nav-compass";
    wrap.style.cssText = [
      "position:fixed",
      "top:15%",
      "left:50%",
      "transform:translateX(-50%)",
      "z-index:99990",
      "display:none",
      "flex-direction:column",
      "align-items:center",
      "gap:8px",
      "pointer-events:none",
      "user-select:none",
      "font-family:'Segoe UI',Tahoma,sans-serif"
    ].join(";");
    const arrowRing = document.createElement("div");
    arrowRing.style.cssText = [
      "width:96px",
      "height:72px",
      "perspective:240px",
      "display:flex",
      "align-items:center",
      "justify-content:center"
    ].join(";");
    const arrow = document.createElement("div");
    arrow.style.cssText = "width:76px;height:76px;display:flex;align-items:center;justify-content:center;transform-style:preserve-3d;transition:transform .1s linear;";
    arrow.innerHTML = `<svg width="74" height="74" viewBox="0 0 24 24" fill="none" style="filter:drop-shadow(0 10px 10px rgba(0,0,0,0.85)) drop-shadow(0 0 14px rgba(53,224,208,0.75));"><path d="M12 1.5L21 21L12 16L3 21L12 1.5Z" fill="#35e0d0" stroke="#06090f" stroke-width="0.9"/></svg>`;
    arrowRing.appendChild(arrow);
    const pill = document.createElement("div");
    pill.style.cssText = [
      "pointer-events:auto",
      "cursor:pointer",
      "display:flex",
      "align-items:center",
      "gap:10px",
      "background:rgba(6,9,15,0.88)",
      "backdrop-filter:blur(8px)",
      "border:1px solid rgba(53,224,208,0.45)",
      "border-radius:999px",
      "padding:6px 14px",
      "color:#e6f1ff",
      "box-shadow:0 8px 24px rgba(0,0,0,0.65)",
      "direction:rtl"
    ].join(";");
    const text = document.createElement("div");
    text.style.cssText = "font-size:12.5px;font-weight:700;white-space:nowrap;";
    const toggleTag = document.createElement("span");
    toggleTag.style.cssText = "font-size:10.5px;color:#9fb2c9;border-right:1px solid rgba(255,255,255,0.16);padding-right:8px;";
    toggleTag.textContent = "\u0627\u0636\u063A\u0637 \u0644\u0644\u062A\u0628\u062F\u064A\u0644 \u0644\u0646\u0642\u0637\u0629 \u0627\u0644\u062A\u0633\u0644\u064A\u0645";
    pill.append(text, toggleTag);
    wrap.append(arrowRing, pill);
    document.body.appendChild(wrap);
    let mode = "lab";
    pill.addEventListener("click", () => {
      mode = mode === "lab" ? "dropoff" : "lab";
    });
    setInterval(() => {
      if (!engine.isPlaying() || laptop.isOpen() || laptop.isBreaching() || transport.cinematicActive) {
        wrap.style.display = "none";
        return;
      }
      const pos = engine.readPosition();
      if (!pos) {
        wrap.style.display = "none";
        return;
      }
      let target = null;
      if (mode === "dropoff") {
        target = DROP_OFF_LOCATION;
        toggleTag.textContent = "\u0627\u0636\u063A\u0637 \u0644\u0644\u062A\u0628\u062F\u064A\u0644 \u0644\u0644\u0651\u0627\u0628 \u0627\u0644\u062A\u0627\u0644\u064A";
        pill.style.borderColor = "rgba(255,179,71,0.55)";
      } else {
        for (const [id, loc] of Object.entries(LAB_LOCATIONS)) {
          const st = getStatus(id);
          if (st === "unlocked" || st === "in_progress") {
            target = loc;
            break;
          }
        }
        toggleTag.textContent = "\u0627\u0636\u063A\u0637 \u0644\u0644\u062A\u0628\u062F\u064A\u0644 \u0644\u0646\u0642\u0637\u0629 \u0627\u0644\u062A\u0633\u0644\u064A\u0645";
        pill.style.borderColor = "rgba(53,224,208,0.45)";
      }
      if (!target) {
        wrap.style.display = "none";
        return;
      }
      const dx = target.pos.x - pos.x;
      const dy = target.pos.y - pos.y;
      const d2 = Math.round(Math.hypot(dx, dy));
      const beta = memory.isReady() ? memory.readF32(CAMERA.beta[0]) : 0;
      const worldAngle = Math.atan2(dy, dx);
      const camForward = beta - Math.PI;
      let relDeg = (camForward - worldAngle) * 180 / Math.PI % 360;
      if (relDeg > 180) relDeg -= 360;
      if (relDeg < -180) relDeg += 360;
      arrow.style.transform = `rotateX(56deg) rotateZ(${relDeg.toFixed(1)}deg)`;
      const color = mode === "dropoff" ? "#ffb347" : "#35e0d0";
      const pathEl = arrow.querySelector("path");
      if (pathEl) pathEl.setAttribute("fill", color);
      const distBadge = d2 <= 18 ? `<span style="color:#ffb347;">\u0648\u0635\u0644\u062A! \u0627\u062F\u062E\u0644 \u0627\u0644\u0628\u0627\u0628</span>` : `${d2}m`;
      text.innerHTML = `<span style="color:${color};">${target.num === "DROP" ? "DEAD-DROP" : `LAB ${target.num}`}</span> \xB7 ${target.title} <span style="color:#9fb2c9;font-weight:400;">(${distBadge})</span>`;
      wrap.style.display = "flex";
    }, 150);
  }
  async function promptSessionChoice(coreBaseUrl, api) {
    try {
      const me = await api.me();
      if (!me?.user) return "fresh";
      let completed = 0;
      let total = 25;
      try {
        const levels = await api.listLevels();
        if (levels.length > 0) {
          total = levels.length;
          completed = levels.filter((l) => l.status === "completed").length;
        }
      } catch {
      }
      const money = typeof me.state?.money === "number" ? `$${me.state.money.toLocaleString()}` : "$0";
      const rank = me.state?.rank ?? "Street Hacker";
      return await new Promise((resolve2) => {
        const overlay = document.createElement("div");
        overlay.id = "rp-session-choice";
        overlay.style.cssText = [
          "position:fixed",
          "inset:0",
          "z-index:2147483100",
          "background:rgba(6,9,15,0.88)",
          "backdrop-filter:blur(8px)",
          "display:flex",
          "align-items:center",
          "justify-content:center",
          "padding:20px",
          "font-family:'Segoe UI',Tahoma,sans-serif",
          "color:#e6f1ff",
          "direction:rtl"
        ].join(";");
        const card = document.createElement("div");
        card.style.cssText = [
          "width:min(460px,100%)",
          "background:#0c121c",
          "border:1px solid rgba(53,224,208,0.45)",
          "border-radius:12px",
          "padding:24px",
          "box-shadow:0 24px 60px rgba(0,0,0,0.75)"
        ].join(";");
        card.innerHTML = `
        <div style="font-family:'SF Mono',ui-monospace,monospace;font-size:11px;letter-spacing:.18em;color:#35e0d0;margin-bottom:8px;">
          REDPROMPT // SAVED SESSION DETECTED
        </div>
        <h2 style="margin:0 0 8px;font-size:20px;color:#ffffff;">\u0639\u0627\u064A\u0632 \u062A\u0643\u0645\u0644 \u0648\u0644\u0627 \u062A\u0628\u062F\u0623 \u0645\u0646 \u0627\u0644\u0623\u0648\u0644\u061F</h2>
        <p style="margin:0 0 16px;font-size:13px;color:#9fb2c9;line-height:1.6;">
          \u0641\u064A \u062C\u0644\u0633\u0629 \u0645\u062D\u0641\u0648\u0638\u0629 \u0644\u0644\u062D\u0633\u0627\u0628 <strong style="color:#ffb347;">${me.user.username}</strong>
          (${completed}/${total} \u0644\u0627\u0628\u0627\u062A \u0645\u0643\u062A\u0645\u0644\u0629 \xB7 ${money} \xB7 ${rank}).
        </p>
        <div style="display:flex;flex-direction:column;gap:10px;">
          <button id="rp-choice-continue" type="button" style="cursor:pointer;padding:12px 16px;border-radius:8px;border:1px solid #35e0d0;background:rgba(53,224,208,0.14);color:#35e0d0;font-size:14px;font-weight:700;text-align:right;">
            \u25B6 \u0643\u0645\u0651\u0644 \u0645\u0646 \u0622\u062E\u0631 \u0646\u0642\u0637\u0629 \u0648\u0642\u0641\u062A \u0639\u0646\u062F\u0647\u0627 (\u0627\u0633\u062A\u0639\u0627\u062F\u0629 \u0627\u0644\u062D\u0627\u0644\u0629 \u0648\u0627\u0644\u0645\u0648\u0642\u0639 \u0648\u0627\u0644\u0644\u0627\u0628\u0627\u062A)
          </button>
          <button id="rp-choice-fresh" type="button" style="cursor:pointer;padding:12px 16px;border-radius:8px;border:1px solid rgba(255,179,71,0.5);background:rgba(255,179,71,0.08);color:#ffb347;font-size:14px;font-weight:600;text-align:right;">
            \u21BA \u0627\u0628\u062F\u0623 \u0645\u0646 \u0627\u0644\u0623\u0648\u0644 \u062E\u0627\u0644\u0635 (\u0645\u0646 \u0627\u0644\u0645\u0634\u0647\u062F \u0627\u0644\u0627\u0641\u062A\u062A\u0627\u062D\u064A \u0648\u062C\u0644\u0633\u0629 \u062C\u062F\u064A\u062F\u0629)
          </button>
        </div>
      `;
        overlay.appendChild(card);
        document.body.appendChild(overlay);
        const finish = async (mode) => {
          if (mode === "fresh") {
            try {
              await fetch(`${coreBaseUrl}/api/auth/logout`, { method: "POST", credentials: "include" });
            } catch {
            }
          }
          overlay.remove();
          setupAutoClickStart();
          resolve2(mode);
        };
        card.querySelector("#rp-choice-continue")?.addEventListener("click", () => {
          void finish("continue");
        });
        card.querySelector("#rp-choice-fresh")?.addEventListener("click", () => {
          void finish("fresh");
        });
      });
    } catch {
      return "fresh";
    }
  }
  function setupAutoClickStart() {
    const tryClick = () => {
      const btn = document.getElementById("click-to-play-button");
      if (!btn || btn.disabled) return false;
      btn.click();
      return true;
    };
    if (tryClick()) return;
    const timer = setInterval(() => {
      if (tryClick()) clearInterval(timer);
    }, 200);
    setTimeout(() => clearInterval(timer), 12e4);
  }
  var COLD_OPEN_WAYPOINTS = [
    {
      id: "ocean-beach",
      name: "\u0623\u0648\u0634\u0646 \u0628\u064A\u062A\u0634",
      label: "\u0641\u0646\u062F\u0642\u064C \u0635\u063A\u064A\u0631\u064C \u0639\u0644\u0649 \u0627\u0644\u0634\u0627\u0637\u0626 \u2014 \u0648\u0645\u0646\u0647\u064F \u062A\u0628\u062F\u0623\u064F \u0623\u0648\u0644\u0649 \u0627\u0644\u062B\u063A\u0631\u0627\u062A.",
      pos: { x: 252, y: -1275, z: 11.1 },
      view: { look: { x: 225, y: -1275 }, pitch: -0.26, sweep: { yaw: 0.28, pitch: -0.04, durationMs: 4400 } },
      streamMs: 2400
    },
    {
      id: "vcpd-hq",
      name: "\u0645\u0642\u0631 \u0627\u0644\u0634\u0631\u0637\u0629",
      label: "\u0633\u062C\u0644\u0651\u0627\u062A\u064C \u0645\u063A\u0644\u0642\u0629\u060C \u0648\u062D\u0642\u0627\u0626\u0642\u064F \u0644\u0645 \u064A\u0643\u0646 \u0644\u0647\u0627 \u0623\u0646 \u062A\u0638\u0647\u0631.",
      pos: { x: 400, y: -465, z: 10.7 },
      view: { look: { x: 385, y: -478 }, pitch: -0.28, sweep: { yaw: -0.26, pitch: -0.04, durationMs: 4400 } },
      streamMs: 2800
    },
    {
      id: "starfish-bridge",
      name: "\u0628\u0648\u0627\u0628\u0629 \u0633\u062A\u0627\u0631\u0641\u064A\u0634",
      label: "\u0627\u0644\u062D\u0627\u062C\u0632\u064F \u0627\u0644\u0641\u0627\u0635\u0644\u064F \u0646\u062D\u0648\u064E \u0623\u0635\u062D\u0627\u0628\u0650 \u0627\u0644\u0646\u0641\u0648\u0630 \u0641\u064A \u0627\u0644\u0645\u062F\u064A\u0646\u0629.",
      pos: { x: -150, y: -470, z: 11.4 },
      view: { look: { x: -181, y: -471 }, pitch: -0.26, sweep: { yaw: 0.24, pitch: -0.04, durationMs: 4400 } },
      streamMs: 3200
    },
    {
      id: "downtown-bank",
      name: "\u0628\u0646\u0643 \u0641\u0627\u064A\u0633 \u0633\u064A\u062A\u064A",
      label: "\u0627\u062A\u0628\u0639\u0652 \u0645\u0633\u0627\u0631\u064E \u0627\u0644\u0623\u0645\u0648\u0627\u0644\u0650 \u0644\u062A\u0635\u0644\u064E \u0625\u0644\u0649 \u0642\u0644\u0628\u0650 \u0627\u0644\u0634\u0628\u0643\u0629.",
      pos: { x: -869, y: -340, z: 11.2 },
      view: { look: { x: -899, y: -336 }, pitch: -0.22, sweep: { yaw: -0.28, pitch: -0.04, durationMs: 4800 } },
      streamMs: 3500
    }
  ];
  var COLD_OPEN_NETWORK_NODES = [
    { id: "lifeguard-hq", name: "\u0646\u0642\u0637\u0629 \u0627\u0644\u0634\u0627\u0637\u0626", pos: { x: 150.1, y: -1511.8, z: 10 } },
    { id: "washington-beach-store", name: "\u0648\u0627\u0634\u0646\u0637\u0646 \u0628\u064A\u062A\u0634", pos: { x: 116.9, y: -934.4, z: 11.7 } },
    { id: "malibu-sso", name: "\u0646\u0627\u062F\u064A \u0645\u0627\u0644\u064A\u0628\u0648", pos: { x: 477, y: -65.5, z: 11.5 } },
    { id: "vice-surf", name: "\u0641\u0627\u064A\u0633 \u0628\u0648\u064A\u0646\u062A", pos: { x: 382.8, y: 207.6, z: 12.3 } },
    { id: "beach-camera-archive", name: "\u0623\u0631\u0634\u064A\u0641 \u0627\u0644\u0643\u0627\u0645\u064A\u0631\u0627\u062A", pos: { x: 417.6, y: 981.7, z: 14 } },
    { id: "starfish-gate", name: "\u062A\u062D\u0643\u0645 \u0627\u0644\u0643\u0648\u0628\u0631\u064A", pos: { x: -372.6, y: -463.3, z: 11.3 } },
    { id: "boatyard-logistics", name: "\u0627\u0644\u0645\u064A\u0646\u0627\u0621", pos: { x: -627.9, y: -1488.7, z: 11 } },
    { id: "sunshine-autos-auction", name: "\u0635\u0646 \u0634\u0627\u064A\u0646 \u0623\u0648\u062A\u0648\u0632", pos: { x: -975.5, y: -841.8, z: 8.2 } },
    { id: "print-works", name: "\u0627\u0644\u0645\u0637\u0628\u0639\u0629", pos: { x: -1059.6, y: -261.6, z: 11.4 } },
    { id: "kaufman-cabs", name: "\u0643\u0648\u0641\u0645\u0627\u0646 \u0643\u0627\u0628\u0632", pos: { x: -1010.4, y: 199.1, z: 11.4 } },
    { id: "vcpr-radio", name: "\u0625\u0630\u0627\u0639\u0629 VCPR", pos: { x: -871.1, y: 744.2, z: 12.9 } },
    { id: "interglobal-pipeline", name: "\u0625\u0646\u062A\u0631\u062C\u0644\u0648\u0628\u0627\u0644", pos: { x: -37.7, y: 918.6, z: 11.5 } },
    { id: "core-memory", name: "CORE // \u0627\u0644\u0646\u0648\u0627\u0629", pos: { x: -567.8, y: 794.7, z: 11.5 }, kind: "core" }
  ];
  function start() {
    const { coreBaseUrl, wsUrl } = resolveConfig();
    const addresses = parseAddressBook(addresses_default);
    const memory = new WasmMemoryAdapter(() => wasmHeaps());
    const cheats = makeCheatAdapter(installCheatGuard(addresses));
    const api = new CoreApiClient(coreBaseUrl);
    const labProtocol = coreBaseUrl.startsWith("https") ? "https" : "http";
    const laptop = mountLaptop(api, labProtocol);
    const transport = new WsBridgeTransport(
      wsUrl,
      (data) => {
        const msg = data;
        if (msg.type === "state" && msg.payload) {
          laptop.setPlayerState(msg.payload);
          void laptop.refreshInbox();
        }
        void bridge.handleServerMessage(data);
      },
      () => laptop.notify("Connected to RedPrompt")
    );
    const bridge = new GameBridge({
      memory,
      cheats,
      addresses,
      transport,
      hooks: {
        onNotify: (message) => laptop.notify(message),
        onUnlockZone: (zone) => laptop.notify(`Zone unlocked: ${zone}`),
        onMoneyUpdated: () => {
        },
        // D56: physically opens the world by installing a real GTA VC save (the engine's own mission
        // flags gate bridges/islands, which this platform otherwise never advances) and reloading into
        // it. Money/stats from the save are stale the instant it loads; Core's own reconciliation loop
        // (bridge.reconcileMoney, already running) overwrites them within a couple of seconds.
        onLoadWorldTemplate: async (template) => {
          try {
            laptop.notify("The city is shifting \u2014 hold on.");
            await installWorldSave(`${WORLD_SAVE_ASSETS}${template}.b`, WORLD_SAVE_SLOT);
            triggerWorldLoad();
          } catch (err) {
            console.error("world template load failed:", err);
          }
        }
      }
    });
    const engine = makeEngine(memory, addresses, transport);
    const params = new URLSearchParams(window.location.search);
    const tpTarget = params.get("tp")?.trim() ?? "";
    const pendingWorldLoadSlot = sessionStorage.getItem("rp-load-world-slot");
    sessionStorage.removeItem("rp-load-world-slot");
    const sessionModePromise = pendingWorldLoadSlot || tpTarget || params.has("menu") || params.has("nointro") ? Promise.resolve("continue") : promptSessionChoice(coreBaseUrl, api).then((mode) => {
      if (mode === "fresh") transport.resumeCancelled = true;
      return mode;
    });
    let control = Promise.resolve(true);
    const coldOpen = createColdOpen({
      engine,
      waypoints: COLD_OPEN_WAYPOINTS,
      networkNodes: COLD_OPEN_NETWORK_NODES,
      awaitControl: () => control,
      assets: INTRO_ASSETS
    });
    const playIntro = () => {
      if (coldOpen.isPlaying()) return Promise.resolve();
      control = Promise.resolve(true);
      return coldOpen.play();
    };
    const introFinished = new Promise((resolve2) => {
      if (params.has("nointro") || params.has("menu")) return resolve2();
      const watch = setInterval(() => {
        if (!engine.isPlaying()) return;
        clearInterval(watch);
        void sessionModePromise.then((mode) => {
          if (mode === "continue") {
            control = skipGameIntro(engine);
            void control.then(() => resolve2());
            return;
          }
          const unmute = muteGame();
          control = skipGameIntro(engine);
          void Promise.all([control, coldOpen.play()]).then(() => {
            unmute();
            resolve2();
          });
        });
      }, 250);
    });
    void introFinished.then(() => {
      const show = () => {
        void laptop.waitSignedOut().then((signedOut) => {
          if (signedOut) laptop.open();
        });
      };
      if (engine.isPlaying()) return show();
      const wait = setInterval(() => {
        if (!engine.isPlaying()) return;
        clearInterval(wait);
        show();
      }, 1e3);
    });
    transport.connect();
    if (pendingWorldLoadSlot) {
      setupAutoClickStart();
      setupAutoLoadGame(memory, addresses, Number(pendingWorldLoadSlot));
    } else {
      if (tpTarget) setupAutoClickStart();
      setupAutoStart(memory, addresses);
    }
    setupArrowMovement();
    const proximity = setupLabProximity(engine, laptop, api);
    setupNavCompass(engine, memory, laptop, transport, proximity.getStatus);
    setupResume(coreBaseUrl, engine, transport, (m) => laptop.notify(m), introFinished);
    if (tpTarget) {
      transport.resumeCancelled = true;
      void (async () => {
        const normalized = /^\d+$/.test(tpTarget) ? tpTarget.padStart(2, "0") : tpTarget;
        const match = Object.entries(LAB_LOCATIONS).find(
          ([id, loc]) => id === normalized || `M${loc.num}` === normalized.toUpperCase() || loc.num === normalized
        );
        if (!match) {
          laptop.notify(`Unknown ?tp target: ${tpTarget}`);
          return;
        }
        const [labId] = match;
        try {
          await api.me();
        } catch {
          try {
            await api.login("tester", "tester123");
          } catch {
            try {
              await api.register("tester", "tester@redprompt.local", "tester123");
            } catch {
            }
          }
          await laptop.checkAuth();
        }
        try {
          await fetch(`${coreBaseUrl}/api/dev/unlock-through`, {
            method: "POST",
            credentials: "include",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ labId })
          });
        } catch {
        }
        while (!engine.isPlaying()) await sleep2(250);
        await skipGameIntro(engine);
        await proximity.refreshStatuses();
        await laptop.refreshLevels();
        await window.RedPrompt.tpToLab(labId);
      })();
    }
    const waitForModule = setInterval(() => {
      if (memory.isReady()) {
        clearInterval(waitForModule);
        bridge.startLoops(1e3, 2e3);
        laptop.notify("RedPrompt linked to game memory");
      }
    }, 1e3);
    void laptop.refreshLevels().catch(() => {
    });
    window.RedPrompt = {
      bridge,
      laptop,
      api,
      transport,
      addresses,
      engine,
      coldOpen,
      playIntro,
      // D56 testing helpers: window.RedPrompt.loadWorld("world_unlocked") installs + reloads exactly
      // like the real onLoadWorldTemplate effect would.
      loadWorld: async (template) => {
        await installWorldSave(`${WORLD_SAVE_ASSETS}${template}.b`, WORLD_SAVE_SLOT);
        triggerWorldLoad();
      },
      // Demo / judging helpers: teleport right outside any lab (by id or number e.g. "01", "M20")
      // or list all 25 labs with their current unlock status and coordinates.
      tpToLab: async (labIdOrNum) => {
        const needle = labIdOrNum.trim().toLowerCase().replace(/^m/, "").replace(/^lab\s*/, "");
        const match = Object.entries(LAB_LOCATIONS).find(
          ([id2, loc2]) => id2 === labIdOrNum.trim() || loc2.num === needle.padStart(2, "0")
        );
        if (!match) {
          console.warn("Unknown lab:", labIdOrNum);
          return false;
        }
        const [id, loc] = match;
        transport.resumeCancelled = true;
        await proximity.refreshStatuses();
        await engine.teleportHold({ x: loc.pos.x + loc.trigger + 3, y: loc.pos.y, z: loc.pos.z }, 1500);
        laptop.notify(`Teleported to LAB ${loc.num}: ${loc.title} (${id})`);
        return true;
      },
      listLabs: async () => {
        await proximity.refreshStatuses();
        const rows = Object.entries(LAB_LOCATIONS).map(([id, loc]) => ({
          num: `M${loc.num}`,
          id,
          title: loc.title,
          status: proximity.getStatus(id),
          pos: `${loc.pos.x}, ${loc.pos.y}, ${loc.pos.z}`
        }));
        console.table(rows);
        return rows;
      }
    };
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
