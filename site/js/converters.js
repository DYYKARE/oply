import { $, esc, copyButton } from "./common.js";
const categories = {
  Length: [
    ["Millimeter", 0.001],
    ["Centimeter", 0.01],
    ["Meter", 1],
    ["Kilometer", 1000],
    ["Inch", 0.0254],
    ["Foot", 0.3048],
    ["Yard", 0.9144],
    ["Mile", 1609.344],
  ],
  Mass: [
    ["Milligram", 0.000001],
    ["Gram", 0.001],
    ["Kilogram", 1],
    ["Metric tonne", 1000],
    ["Ounce", 0.028349523125],
    ["Pound", 0.45359237],
  ],
  Temperature: [
    ["Celsius", 1],
    ["Fahrenheit", 1],
    ["Kelvin", 1],
  ],
  Volume: [
    ["Milliliter", 0.001],
    ["Liter", 1],
    ["Cubic meter", 1000],
    ["US teaspoon", 0.00492892159375],
    ["US tablespoon", 0.01478676478125],
    ["US fluid ounce", 0.0295735295625],
    ["US cup", 0.2365882365],
    ["US pint", 0.473176473],
    ["US gallon", 3.785411784],
  ],
  Area: [
    ["Square millimeter", 0.000001],
    ["Square centimeter", 0.0001],
    ["Square meter", 1],
    ["Square kilometer", 1e6],
    ["Hectare", 10000],
    ["Square inch", 0.00064516],
    ["Square foot", 0.09290304],
    ["Acre", 4046.8564224],
    ["Square mile", 2589988.110336],
  ],
  Speed: [
    ["Meters / second", 1],
    ["Kilometers / hour", 1 / 3.6],
    ["Miles / hour", 0.44704],
    ["Feet / second", 0.3048],
    ["Knot", 0.514444444444],
  ],
  "Data size": [
    ["Bit", 0.125],
    ["Byte", 1],
    ["Kilobyte", 1000],
    ["Megabyte", 1e6],
    ["Gigabyte", 1e9],
    ["Terabyte", 1e12],
    ["Kibibyte", 1024],
    ["Mebibyte", 1048576],
    ["Gibibyte", 1073741824],
    ["Tebibyte", 1099511627776],
  ],
  Time: [
    ["Millisecond", 0.001],
    ["Second", 1],
    ["Minute", 60],
    ["Hour", 3600],
    ["Day", 86400],
    ["Week", 604800],
    ["Year (365 days)", 31536000],
  ],
};
const units = {
  id: "units",
  name: "Unit converter",
  desc: "Convert everyday measurements in a few clicks.",
  category: "Converters",
  icon: "⇄",
  render(root) {
    root.innerHTML = `<div class="stack"><div class="field"><label for="unit-category">Measurement</label><select id="unit-category">${Object.keys(
      categories,
    )
      .map((k) => `<option>${esc(k)}</option>`)
      .join(
        "",
      )}</select></div><div class="grid-three"><div class="field"><label for="unit-value">Value</label><input id="unit-value" type="number" value="1" step="any"></div><div class="field"><label for="unit-from">From</label><select id="unit-from"></select></div><div class="field"><label for="unit-to">To</label><select id="unit-to"></select></div></div><div><button id="unit-swap" class="button">⇄ Swap units</button></div><div class="output-head"><strong>Result</strong>${copyButton("unit-result")}</div><div class="metric"><span>Converted value</span><strong id="unit-result">—</strong></div></div>`;
    let from = $(root, "#unit-from"),
      to = $(root, "#unit-to");
    function options() {
      let arr = categories[$(root, "#unit-category").value];
      from.innerHTML = to.innerHTML = arr
        .map(([n], i) => `<option value="${i}">${esc(n)}</option>`)
        .join("");
      from.value = arr.length > 2 ? "2" : "0";
      to.value = arr.length > 1 ? "1" : "0";
      run();
    }
    function run() {
      let str = $(root, "#unit-value").value,
        arr = categories[$(root, "#unit-category").value],
        a = Number(from.value),
        b = Number(to.value),
        v = Number(str);
      if (str === "" || !Number.isFinite(v)) {
        $(root, "#unit-result").textContent = "—";
        return;
      }
      let result;
      if ($(root, "#unit-category").value === "Temperature") {
        let c = a === 0 ? v : a === 1 ? ((v - 32) * 5) / 9 : v - 273.15;
        result = b === 0 ? c : b === 1 ? (c * 9) / 5 + 32 : c + 273.15;
      } else result = (v * arr[a][1]) / arr[b][1];
      $(root, "#unit-result").textContent =
        `${Number(result.toPrecision(12))} ${arr[b][0]}`;
    }
    $(root, "#unit-category").onchange = options;
    [from, to, $(root, "#unit-value")].forEach((el) =>
      el.addEventListener("input", run),
    );
    $(root, "#unit-swap").onclick = () => {
      [from.value, to.value] = [to.value, from.value];
      run();
    };
    options();
  },
};
const numbase = {
  id: "numbase",
  name: "Number base converter",
  desc: "Convert large integers between binary, octal, decimal, and hex.",
  category: "Converters",
  icon: "101",
  render(root) {
    root.innerHTML = `<div class="stack">${[
      ["binary", 2],
      ["octal", 8],
      ["decimal", 10],
      ["hex", 16],
    ]
      .map(
        ([name, base]) =>
          `<div class="field"><div class="output-head"><label for="numbase-${name}">${name[0].toUpperCase() + name.slice(1)} (base ${base})</label>${copyButton("numbase-" + name)}</div><input id="numbase-${name}" class="mono" spellcheck="false" placeholder="0"></div>`,
      )
      .join(
        "",
      )}<div id="numbase-error" class="error" role="status"></div><p class="hint">Integers are handled with arbitrary precision.</p></div>`;
    let sets = [
      ["binary", 2],
      ["octal", 8],
      ["decimal", 10],
      ["hex", 16],
    ];
    sets.forEach(
      ([name, base]) =>
        ($(root, "#numbase-" + name).oninput = (e) => {
          let s = e.target.value.trim().toLowerCase(),
            neg = s.startsWith("-");
          if (neg) s = s.slice(1);
          if (!s) {
            sets
              .filter((x) => x[0] !== name)
              .forEach(([n]) => ($(root, "#numbase-" + n).value = ""));
            $(root, "#numbase-error").textContent = "";
            return;
          }
          try {
            let n = 0n;
            for (let ch of s) {
              let d = parseInt(ch, 36);
              if (!Number.isInteger(d) || d >= base) throw Error();
              n = n * BigInt(base) + BigInt(d);
            }
            if (neg) n = -n;
            sets
              .filter((x) => x[0] !== name)
              .forEach(
                ([k, b]) => ($(root, "#numbase-" + k).value = n.toString(b)),
              );
            $(root, "#numbase-error").textContent = "";
          } catch (err) {
            $(root, "#numbase-error").textContent =
              `Enter valid base-${base} digits.`;
          }
        }),
    );
  },
};
export const converterTools = [units, numbase];
