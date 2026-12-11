import { useState } from 'react';
import { copyCsv } from './utils.js';

export default function CopyButton({ getRows }) {
  const [copied, setCopied] = useState(false);
  async function handleClick() {
    if (await copyCsv(getRows())) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    }
  }
  return (
    <button type="button" className="ghost" onClick={handleClick}>
      {copied ? 'Copied!' : 'Copy CSV'}
    </button>
  );
}
