import React, { useState } from 'react';
import { RefreshCw, ArrowLeftRight, Leaf, Sprout, Compass } from 'lucide-react';

export const BudgetConverter = ({
  currencies = ['INR', 'EUR', 'USD', 'GBP', 'JPY'],
  onConvert,
  onError,
}) => {
  const [amount, setAmount] = useState('1000');
  const [fromCurrency, setFromCurrency] = useState('INR');
  const [toCurrency, setToCurrency] = useState('EUR');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [converted, setConverted] = useState(null);

  const handleConvert = async () => {
    const amountNum = Number(amount);
    if (!amount || isNaN(amountNum) || amountNum <= 0) {
      const msg = 'Please enter a valid amount greater than zero';
      setErrorMsg(msg);
      if (onError) onError(msg);
      return;
    }

    setErrorMsg('');

    if (fromCurrency === toCurrency) {
      setConverted({
        from: fromCurrency,
        to: toCurrency,
        rate: 1,
        convertedAmount: amountNum,
      });
      if (onConvert) onConvert(amountNum, fromCurrency, toCurrency);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(
        `https://api.frankfurter.dev/v1/latest?base=${fromCurrency}&symbols=${toCurrency}`
      );
      if (!res.ok) throw new Error('Failed to fetch exchange rates');

      const data = await res.json();
      const rate = data.rates?.[toCurrency];
      if (!rate) throw new Error(`Rate unavailable for ${toCurrency}`);

      const convertedAmount =
        Math.round((amountNum * rate + Number.EPSILON) * 100) / 100;

      setConverted({
        from: fromCurrency,
        to: toCurrency,
        rate: Math.round((rate + Number.EPSILON) * 10000) / 10000,
        convertedAmount,
        date: data.date,
      });
      if (onConvert) onConvert(amountNum, fromCurrency, toCurrency);
    } catch (error) {
      const msg = 'Currency conversion failed. Please try again.';
      setErrorMsg(msg);
      if (onError) onError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSwap = () => {
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
  };

  const natureInputClass =
    'w-full rounded-xl border-2 border-[#1B3A24] bg-[#FCFDF9] px-3.5 py-2.5 text-sm font-bold text-[#14291A] placeholder-[#7A8F7E] shadow-[3px_3px_0px_#1B3A24] focus:outline-none focus:bg-white focus:translate-x-[1px] focus:translate-y-[1px] focus:shadow-[2px_2px_0px_#1B3A24] transition-all';

  return (
    <div className='w-full max-w-sm overflow-hidden rounded-2xl border-[3px] border-[#1B3A24] bg-[#F6F8F1] shadow-[6px_6px_0px_#1B3A24] font-sans text-[#14291A]'>
      {/* Deep Forest Striped Header */}
      <div
        className='relative flex items-center justify-between border-b-[3px] border-[#1B3A24] px-5 py-4 overflow-hidden'
        style={{
          backgroundColor: '#234B2E',
          backgroundImage:
            'repeating-linear-gradient(-45deg, transparent, transparent 10px, rgba(255,255,255,0.06) 10px, rgba(255,255,255,0.06) 20px)',
        }}
      >
        <div className='relative z-10'>
          <h3 className='text-lg font-black uppercase leading-tight tracking-wide text-[#F4F8EA]'>
            Currency
            <br />
            Converter
          </h3>
        </div>

        <div className='relative z-10 flex items-center gap-2'>
          <span className='inline-flex items-center gap-1 -rotate-3 rounded-full border-2 border-[#1B3A24] bg-[#E3F4B4] px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-[#1B3A24] shadow-[3px_3px_0px_#102315]'>
            <Sprout className='h-3 w-3' />
            Live Rates
          </span>
        </div>

        <Leaf
          className='absolute -right-2 -top-2 h-12 w-12 rotate-45 text-[#17331F] opacity-50 pointer-events-none'
          aria-hidden='true'
        />
      </div>

      {/* Subtle Botanical Dot-Grid Body */}
      <div
        className='space-y-4 p-5'
        style={{
          backgroundImage:
            'radial-gradient(rgba(35, 75, 46, 0.14) 1.2px, transparent 1.2px)',
          backgroundSize: '16px 16px',
        }}
      >
        {/* Amount Input */}
        <div className='space-y-1.5'>
          <label className='flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-[#2B5235]'>
            Amount
          </label>
          <input
            type='number'
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder='0.00'
            className={`${natureInputClass} text-base`}
          />
        </div>

        {/* From / Swap / To */}
        <div className='grid grid-cols-[1fr,auto,1fr] items-end gap-2.5'>
          <div className='space-y-1.5'>
            <label className='block text-[11px] font-black uppercase tracking-wider text-[#2B5235]'>
              From
            </label>
            <select
              value={fromCurrency}
              onChange={(e) => setFromCurrency(e.target.value)}
              className={`${natureInputClass} cursor-pointer`}
            >
              {currencies.map((curr) => (
                <option key={curr} value={curr}>
                  {curr}
                </option>
              ))}
            </select>
          </div>

          <button
            type='button'
            onClick={handleSwap}
            title='Swap currencies'
            className='flex h-[42px] w-[42px] items-center justify-center rounded-xl border-2 border-[#1B3A24] bg-[#E8F0D8] text-[#1B3A24] shadow-[3px_3px_0px_#1B3A24] hover:bg-[#D8E7BE] active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0px_#1B3A24] transition-all'
          >
            <ArrowLeftRight className='h-4 w-4' />
          </button>

          <div className='space-y-1.5'>
            <label className='block text-[11px] font-black uppercase tracking-wider text-[#2B5235]'>
              To
            </label>
            <select
              value={toCurrency}
              onChange={(e) => setToCurrency(e.target.value)}
              className={`${natureInputClass} cursor-pointer`}
            >
              {currencies.map((curr) => (
                <option key={curr} value={curr}>
                  {curr}
                </option>
              ))}
            </select>
          </div>
        </div>

        {errorMsg && (
          <div className='rounded-lg border-2 border-[#7A271A] bg-[#FEF3F2] px-3 py-2 text-xs font-bold text-[#7A271A]'>
            {errorMsg}
          </div>
        )}

        {/* Organic Vine-Style Dashed Divider */}
        <div className='relative flex items-center py-1'>
          <div className='flex-grow border-t-2 border-dashed border-[#8EA88E]' />
          <Leaf className='mx-2 h-4 w-4 text-[#4C7A54]' />
          <div className='flex-grow border-t-2 border-dashed border-[#8EA88E]' />
        </div>

        {/* Result + Moss Pill Convert Button */}
        <div className='flex items-center justify-between gap-3 pt-1'>
          <div className='min-w-0'>
            {converted ? (
              <>
                <div className='text-[10px] font-bold uppercase tracking-wider text-[#547058]'>
                  1 {converted.from} = {converted.rate} {converted.to}
                  {converted.date ? ` • ${converted.date}` : ''}
                </div>
                <div className='truncate text-2xl font-black tracking-tight text-[#14291A]'>
                  {converted.convertedAmount.toLocaleString()}{' '}
                  <span className='text-sm font-bold text-[#4C7A54]'>
                    {converted.to}
                  </span>
                </div>
              </>
            ) : (
              <div className='text-xs font-bold text-[#547058]'>
                Click Convert for live rate
              </div>
            )}
          </div>

          {/* Botanical Pill Button */}
          <button
            type='button'
            onClick={handleConvert}
            disabled={loading || !amount || isNaN(Number(amount))}
            className='shrink-0 flex items-center gap-2.5 rounded-full border-2 border-[#1B3A24] bg-[#B7E35A] py-2 pl-2 pr-5 text-sm font-bold text-[#14291A] shadow-[3px_3px_0px_#1B3A24] hover:bg-[#A8D947] active:translate-x-[1px] active:translate-y-[1px] active:shadow-[1px_1px_0px_#1B3A24] disabled:opacity-50 disabled:cursor-not-allowed transition-all'
          >
            <span className='flex h-8 w-8 items-center justify-center rounded-full bg-[#1B3A24] text-[#D7F58E]'>
              {loading ? (
                <RefreshCw className='h-4 w-4 animate-spin' />
              ) : (
                <Compass className='h-4 w-4' />
              )}
            </span>
            <span>{loading ? 'Wait...' : 'Convert'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
