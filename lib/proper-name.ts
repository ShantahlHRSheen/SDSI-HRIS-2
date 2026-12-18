// Names typed in all capitals in the HRIS ("JEBETH L. Guinto", "FRANK JONH
// PAUL V. DELA CRUZ") in normal capitalization for the certificate:
// "Jebeth L. Guinto", "Frank Jonh Paul V. Dela Cruz". Initials and Roman
// numerals stay as they are.
export function properName(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .map((w) => {
      if (!/[A-ZÑ]{2}/.test(w) || w !== w.toUpperCase() || /^(II|III|IV|VI|VII)$/.test(w)) return w;
      return w.toLowerCase().replace(/(^|[-'])([a-zñ])/g, (_, a: string, b: string) => a + b.toUpperCase());
    })
    .join(" ");
}
