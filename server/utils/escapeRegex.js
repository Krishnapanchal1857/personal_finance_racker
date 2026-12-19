// Makes user input safe to embed in a RegExp (prevents regex injection / ReDoS patterns).
export default (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
