'use client'

import React, { useState } from 'react';

function computeCRC16X25(hexStr: string): { crc: number; hi: string; lo: string } {
  // Convert hex string to byte array
  const bytes: number[] = [];
  for (let i = 0; i < hexStr.length; i += 2) {
    bytes.push(parseInt(hexStr.substr(i, 2), 16));
  }

  let crc = 0xFFFF;

  for (let i = 0; i < bytes.length; i++) {
    crc ^= bytes[i];
    for (let j = 0; j < 8; j++) {
      if (crc & 0x0001) crc = (crc >> 1) ^ 0x8408;
      else crc >>= 1;
    }
  }

  crc ^= 0xFFFF;

  let hi = ((crc >> 8) & 0xFF).toString(16).toUpperCase().padStart(2, '0');
  let lo = (crc & 0xFF).toString(16).toUpperCase().padStart(2, '0');
  return { crc, hi, lo };
}

export default function Page() {
  const [input, setInput] = useState('');
  const [rawHex, setRawHex] = useState('');
  const [result, setResult] = useState<{
    crc: number;
    hi: string;
    lo: string;
    inputDisplay: string;
    fullFrame: string;
  } | null>(null);

  const [error, setError] = useState('');
  const [copyText, setCopyText] = useState('复制完整报文');

  function cleanInput(str: string) {
    return str.replace(/\s+/g, '');
  }

  function formatWithSpaces(str: string) {
    return str.match(/.{1,2}/g)?.join(' ') ?? '';
  }

  function handleGenerate() {
    setResult(null);
    setError('');
    const hex = cleanInput(input);
    setRawHex(hex);
    if (!hex.match(/^[0-9a-fA-F]*$/) || hex.length === 0 || hex.length % 2 !== 0) {
      setError('请输入有效的偶数位 16 进制报文');
      return;
    }
    try {
      const { crc, hi, lo } = computeCRC16X25(hex);
      const inputDisplay = formatWithSpaces(hex);
      const fullFrame = (inputDisplay + ' ' + lo + ' ' + hi).replace(/\s+/g, ' ').trim();
      setResult({
        crc,
        hi,
        lo,
        inputDisplay,
        fullFrame,
      });
    } catch {
      setError('请输入有效的偶数位 16 进制报文');
    }
  }

  async function handleCopy() {
    if (result) {
      try {
        await navigator.clipboard.writeText(result.fullFrame);
        setCopyText('已复制！');
        setTimeout(() => setCopyText('复制完整报文'), 1500);
      } catch {}
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 py-12">
      <div className="w-full max-w-3xl px-4">
        <h1 className="text-3xl md:text-4xl font-bold text-gray-900 text-center mb-6 select-none tracking-wide">
          CRC-16/X25 工业报文校验码计算器（Turck专用）
        </h1>
        <div className="bg-white rounded-xl shadow-sm p-8 flex flex-col gap-6">
          <textarea
            value={input}
            onChange={e => {
              setInput(e.target.value.toUpperCase());
              setError('');
              setResult(null);
            }}
            className="w-full min-h-[120px] md:min-h-[160px] resize-none bg-gray-50 text-lg font-mono rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-400 p-4 placeholder-gray-400"
            placeholder="请输入 16 进制原始报文，例如：AA 09 09 68 00 00 00"
            spellCheck={false}
            autoFocus
          />
          <div className="flex flex-col items-center">
            <button
              type="button"
              className="w-full md:w-2/3 h-14 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-lg font-semibold shadow-md transition disabled:opacity-60"
              onClick={handleGenerate}
            >
              生成校验码
            </button>
            {error && (
              <div className="mt-3 text-red-500 text-center text-base transition">
                {error}
              </div>
            )}
          </div>
        </div>

        {result && (
          <div className="mt-8 flex flex-col gap-0 items-center">
            <div className="w-full md:w-4/5 bg-white rounded-xl shadow-md p-6">
              {/* 结果区块1 */}
              <div className="flex flex-col md:flex-row md:items-center justify-between">
                <span className="text-base md:text-lg text-gray-600 font-medium">
                  CRC-16/X25 校验结果：
                </span>
                <span className="mt-2 md:mt-0 text-2xl font-mono font-bold text-gray-900 tracking-wider">
                  {result.crc}
                </span>
                <span className="mt-2 md:mt-0 md:ml-6 flex-shrink-0 text-gray-500 font-mono text-base">
                  高字节：{result.hi} | 低字节：{result.lo}
                </span>
              </div>
              {/* 分隔线 */}
              <div className="my-5 border-t border-dashed border-gray-200" />
              {/* 结果区块2 */}
              <div className="flex flex-col md:flex-row md:items-center justify-between">
                <div>
                  <div className="text-base md:text-lg text-gray-600 mb-1 font-medium">
                    完整 RS485 报文 (Turck)：
                  </div>
                  <div className="bg-gray-50 rounded-md p-3 font-mono tracking-wider text-lg text-gray-900 select-text shadow-sm break-all">
                    {result.fullFrame}
                  </div>
                </div>
                <button
                  type="button"
                  className="mt-4 md:mt-0 md:ml-6 whitespace-nowrap rounded-lg bg-green-500 hover:bg-green-600 text-white font-semibold px-5 h-12 shadow transition-all"
                  onClick={handleCopy}
                  disabled={copyText === '已复制！'}
                >
                  {copyText}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}