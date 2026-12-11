import React from 'react';

export type PaymentLogoSize = 'xs' | 'sm' | 'md';

interface PaymentMethodLogoProps {
  methodId?: string;
  label?: string;
  size?: PaymentLogoSize;
  className?: string;
}

const SIZE_CLASSES: Record<PaymentLogoSize, string> = {
  xs: 'w-3.5 h-3.5',
  sm: 'w-[18px] h-[18px]',
  md: 'w-6 h-6',
};

type BrandKey =
  | 'paypay'
  | 'suica'
  | 'pasmo'
  | 'rakuten-pay'
  | 'visa'
  | 'mastercard'
  | 'amex'
  | 'jcb'
  | 'apple-pay'
  | 'google-pay'
  | 'paypal'
  | 'line-pay'
  | 'alipay'
  | 'wechat-pay'
  | 'grabpay'
  | 'kbzpay'
  | 'wavepay'
  | 'cash'
  | 'card'
  | 'debit'
  | 'bank'
  | 'other';

function resolveBrandKey(methodId?: string, label?: string): BrandKey {
  const id = (methodId ?? '').trim().toLowerCase();
  const text = `${id} ${(label ?? '').trim().toLowerCase()}`;

  if (id === 'paypay' || /paypay/.test(text)) return 'paypay';
  if (id === 'suica' || /suica/.test(text)) return 'suica';
  if (id === 'pasmo' || /pasmo/.test(text)) return 'pasmo';
  if (id === 'rakuten-pay' || /rakuten/.test(text)) return 'rakuten-pay';

  if (/visa/.test(text)) return 'visa';
  if (/master\s?card/.test(text)) return 'mastercard';
  if (/amex|american\s?express/.test(text)) return 'amex';
  if (/\bjcb\b/.test(text)) return 'jcb';
  if (/apple\s?pay/.test(text)) return 'apple-pay';
  if (/google\s?pay|gpay/.test(text)) return 'google-pay';
  if (/paypal/.test(text)) return 'paypal';
  if (/line\s?pay/.test(text)) return 'line-pay';
  if (/alipay/.test(text)) return 'alipay';
  if (/wechat/.test(text)) return 'wechat-pay';
  if (/grab\s?pay/.test(text)) return 'grabpay';
  if (/kbz\s?pay|kpay/.test(text)) return 'kbzpay';
  if (/wave\s?pay|wave\s?money/.test(text)) return 'wavepay';

  if (id === 'cash' || /\bcash\b/.test(text)) return 'cash';
  if (id === 'debit' || /debit/.test(text)) return 'debit';
  if (id === 'card' || /credit|card/.test(text)) return 'card';
  if (id === 'bank' || /bank|transfer|wire/.test(text)) return 'bank';
  return 'other';
}

export const PaymentMethodLogo: React.FC<PaymentMethodLogoProps> = ({
  methodId,
  label,
  size = 'sm',
  className = '',
}) => {
  const brand = resolveBrandKey(methodId, label);
  const sizeClass = SIZE_CLASSES[size];

  switch (brand) {
    case 'paypay':
      return (
        <svg
          viewBox="0 0 24 24"
          className={`${sizeClass} shrink-0 ${className}`}
          aria-hidden="true"
        >
          <rect
            x="1"
            y="1"
            width="22"
            height="22"
            rx="4.2"
            fill="#FFFFFF"
            stroke="#FF0033"
            strokeOpacity="0.18"
            strokeWidth="0.75"
          />
          <g transform="translate(1 1) scale(0.9166)" fill="#FF0033">
            <path d="M20.473 0H3.553A3.56 3.56 0 0 0 .009 3.359c14.166-.4 21.057 4.525 19.975 9.435-.974 4.42-5.468 6.115-12.772 6.672l-1.092 4.54h14.353a3.56 3.56 0 0 0 3.552-3.55V3.549A3.56 3.56 0 0 0 20.473 0z" />
            <path d="M19.128 12.815c.564-2.293-3.136-4.414-9.061-5.215l-2.151 8.942c4.966.234 10.607-1.259 11.212-3.727M4.679 24.006H3.552A3.56 3.56 0 0 1 0 20.456V7.512c3.188-.322 6.161-.315 8.769-.062z" />
          </g>
        </svg>
      );

    case 'suica':
      return (
        <svg
          viewBox="0 0 24 24"
          className={`${sizeClass} shrink-0 ${className}`}
          aria-hidden="true"
        >
          <rect
            x="1"
            y="2.5"
            width="22"
            height="19"
            rx="4.2"
            fill="#FFFFFF"
            stroke="#C8DEC0"
            strokeWidth="1"
          />
          <path
            d="M1.5 16.3h21v1.4a3.3 3.3 0 0 1-3.3 3.3H4.8a3.3 3.3 0 0 1-3.3-3.3v-1.4Z"
            fill="#59B224"
          />
          {/* Official Su[ic]a mark */}
          <path
            d="M5.5 8.5c-.45-.4-.95-.58-1.45-.58-.58 0-.95.28-.95.7 0 .45.4.65 1.15.88 1 .32 1.65.78 1.65 1.75 0 1.08-.85 1.82-2.05 1.82-.75 0-1.48-.25-2-.72l.65-.92c.42.38.92.58 1.4.58.55 0 .9-.25.9-.65 0-.45-.38-.66-1.08-.9-1.02-.34-1.72-.8-1.72-1.78 0-1.02.82-1.74 1.98-1.74.7 0 1.35.22 1.85.62l-.33.94Z"
            fill="#1D231D"
          />
          <path
            d="M6.35 9.15h1.05v2.25c0 .48.24.78.65.78.42 0 .68-.3.68-.78V9.15h1.05v3.8H8.8v-.48c-.26.36-.66.58-1.15.58-.8 0-1.3-.56-1.3-1.48V9.15Z"
            fill="#1D231D"
          />
          <circle cx="13.25" cy="10.45" r="3.15" fill="#59B224" />
          <circle cx="11.95" cy="8.8" r="0.52" fill="#FFFFFF" />
          <rect x="11.55" y="9.7" width="0.82" height="2.45" rx="0.4" fill="#FFFFFF" />
          <path
            d="M15.15 10.22a1.15 1.15 0 1 0 0 1.44"
            stroke="#FFFFFF"
            strokeWidth="0.95"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M18.95 10.15c0-.6-.42-.98-1.12-.98-.46 0-.88.14-1.22.38l.35.75c.24-.16.5-.24.75-.24.32 0 .48.14.48.4v.12c-.22-.06-.46-.1-.72-.1-.75 0-1.28.42-1.28 1.15 0 .7.54 1.18 1.24 1.18.42 0 .74-.16.95-.42v.34h.92v-2.58h-.35Zm-.76 1.56c-.18.24-.44.36-.72.36-.3 0-.5-.16-.5-.42 0-.28.22-.44.58-.44.24 0 .46.04.64.1v.4Z"
            fill="#1D231D"
          />
        </svg>
      );

    case 'pasmo':
      return (
        <svg
          viewBox="0 0 24 24"
          className={`${sizeClass} shrink-0 ${className}`}
          aria-hidden="true"
        >
          <rect
            x="1"
            y="2.5"
            width="22"
            height="19"
            rx="4.2"
            fill="#F9F4F7"
            stroke="#E7CEDD"
            strokeWidth="1"
          />
          <path
            d="M1.5 7.4c5.4-2.9 13.6-2.9 21 0v10.3a3.3 3.3 0 0 1-3.3 3.3H4.8a3.3 3.3 0 0 1-3.3-3.3V7.4Z"
            fill="#E6007E"
          />
          {/* Crisp PASMO wordmark */}
          <path
            fill="#FFFFFF"
            fillRule="evenodd"
            clipRule="evenodd"
            d="M3.05 11.1h1.55c.78 0 1.28.45 1.28 1.15 0 .7-.5 1.15-1.28 1.15h-.68v1.45H3.05V11.1Zm.87.74v.82h.58c.3 0 .5-.16.5-.41s-.2-.41-.5-.41h-.58Z"
          />
          <path
            fill="#FFFFFF"
            fillRule="evenodd"
            clipRule="evenodd"
            d="M7.35 11.1h.9l1.25 3.75h-.9l-.22-.74H7.22l-.22.74h-.9l1.25-3.75Zm.45 1.05-.36 1.24h.72l-.36-1.24Z"
          />
          <path
            fill="#FFFFFF"
            d="M11.98 11.98c-.28-.2-.56-.28-.85-.28-.3 0-.5.12-.5.32 0 .22.2.32.66.44.68.18 1.06.48 1.06 1.15 0 .76-.6 1.28-1.45 1.28-.54 0-1.04-.18-1.4-.52l.48-.68c.3.26.62.4.95.4.34 0 .54-.14.54-.36 0-.22-.18-.34-.64-.46-.68-.18-1.08-.48-1.08-1.12 0-.74.58-1.24 1.38-1.24.48 0 .92.14 1.28.42l-.43.65Z"
          />
          <path
            fill="#FFFFFF"
            d="M12.95 11.1h.95l.88 2.15.88-2.15h.95v3.75h-.82v-2.12l-.72 1.72h-.58l-.72-1.72v2.12h-.82V11.1Z"
          />
          <path
            fill="#FFFFFF"
            fillRule="evenodd"
            clipRule="evenodd"
            d="M19.05 11.02c1.12 0 1.92.82 1.92 1.96 0 1.14-.8 1.96-1.92 1.96s-1.92-.82-1.92-1.96c0-1.14.8-1.96 1.92-1.96Zm0 .82c-.6 0-1.02.46-1.02 1.14 0 .68.42 1.14 1.02 1.14s1.02-.46 1.02-1.14c0-.68-.42-1.14-1.02-1.14Z"
          />
        </svg>
      );

    case 'rakuten-pay':
      return (
        <svg
          viewBox="0 0 24 24"
          className={`${sizeClass} shrink-0 ${className}`}
          aria-hidden="true"
        >
          <rect x="1" y="1" width="22" height="22" rx="5.5" fill="#BF0000" />
          {/* Rakuten 'R' + arrow underline */}
          <path
            fill="#FFFFFF"
            fillRule="evenodd"
            clipRule="evenodd"
            d="M8.1 12.1V4.6h3.75c1.82 0 2.95.92 2.95 2.38 0 1.08-.6 1.88-1.6 2.2l1.82 2.92h-2.05l-1.62-2.65H10v2.65H8.1Zm1.9-4.12h1.45c.82 0 1.32-.36 1.32-1.02 0-.65-.5-1.02-1.32-1.02H10v2.04Z"
          />
          <path d="M6.8 13.35h8.2l1.95.95-1.95.95H6.8v-1.9Z" fill="#FFFFFF" />
          {/* Pay */}
          <path
            fill="#FFFFFF"
            fillRule="evenodd"
            clipRule="evenodd"
            d="M6.45 16.55h1.55c.78 0 1.25.42 1.25 1.1 0 .68-.47 1.1-1.25 1.1h-.68v1.3h-.87v-3.5Zm.87.7v.8h.58c.3 0 .48-.15.48-.4s-.18-.4-.48-.4h-.58Z"
          />
          <path
            fill="#FFFFFF"
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12.55 18.2c0-.58-.42-.94-1.12-.94-.46 0-.86.14-1.18.36l.32.68c.24-.14.48-.22.72-.22.3 0 .45.12.45.36v.12c-.22-.06-.44-.1-.7-.1-.72 0-1.24.38-1.24 1.04 0 .64.52 1.08 1.2 1.08.4 0 .7-.14.9-.38v.3h.82v-2.3h-.17Zm-.72 1.44c-.16.2-.4.32-.66.32-.28 0-.46-.14-.46-.36 0-.26.2-.4.54-.4.22 0 .42.04.58.1v.34Z"
          />
          <path
            fill="#FFFFFF"
            d="m13.3 17.35.92 2.15.86-2.15h.9l-1.46 3.3c-.28.64-.65.94-1.32.94-.22 0-.44-.04-.6-.12l.24-.68c.1.04.22.06.34.06.26 0 .42-.12.54-.4l.06-.14-1.42-2.96h.94Z"
          />
        </svg>
      );

    case 'visa':
      return (
        <svg
          viewBox="0 0 24 24"
          className={`${sizeClass} shrink-0 ${className}`}
          aria-hidden="true"
        >
          <rect
            x="1"
            y="2.5"
            width="22"
            height="19"
            rx="4.2"
            fill="#FFFFFF"
            stroke="#DCE3F0"
            strokeWidth="1"
          />
          <g transform="translate(2.4 2.4) scale(0.8)">
            <path
              fill="#1A1F71"
              d="M9.112 8.262L5.97 15.758H3.92L2.374 9.775c-.094-.368-.175-.503-.461-.658C1.447 8.864.677 8.627 0 8.479l.046-.217h3.3a.904.904 0 01.894.764l.817 4.338 2.018-5.102zm8.033 5.049c.008-1.979-2.736-2.088-2.717-2.972.006-.269.262-.555.822-.628a3.66 3.66 0 011.913.336l.34-1.59a5.207 5.207 0 00-1.814-.333c-1.917 0-3.266 1.02-3.278 2.479-.012 1.079.963 1.68 1.698 2.04.756.367 1.01.603 1.006.931-.005.504-.602.725-1.16.734-.975.015-1.54-.263-1.992-.473l-.351 1.642c.453.208 1.289.39 2.156.398 2.037 0 3.37-1.006 3.377-2.564m5.061 2.447H24l-1.565-7.496h-1.656a.883.883 0 00-.826.55l-2.909 6.946h2.036l.405-1.12h2.488zm-2.163-2.656l1.02-2.815.588 2.815zm-8.16-4.84l-1.603 7.496H8.34l1.605-7.496z"
            />
          </g>
        </svg>
      );

    case 'mastercard':
      return (
        <svg
          viewBox="0 0 24 24"
          className={`${sizeClass} shrink-0 ${className}`}
          aria-hidden="true"
        >
          <rect x="1" y="2.5" width="22" height="19" rx="4.2" fill="#1C1B20" />
          <circle cx="9.35" cy="12" r="5" fill="#EB001B" />
          <circle cx="14.65" cy="12" r="5" fill="#F79E1B" />
          <path d="M12 7.75a5 5 0 0 1 0 8.5 5 5 0 0 1 0-8.5Z" fill="#FF5F00" />
        </svg>
      );

    case 'amex':
      return (
        <svg
          viewBox="0 0 24 24"
          className={`${sizeClass} shrink-0 ${className}`}
          aria-hidden="true"
        >
          <rect x="1" y="2.5" width="22" height="19" rx="4.2" fill="#006FCF" />
          <rect
            x="2.4"
            y="3.9"
            width="19.2"
            height="16.2"
            rx="3"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.32"
            strokeWidth="0.9"
          />
          <g transform="translate(0.55 0)">
            <path
              fill="#FFFFFF"
              fillRule="evenodd"
              clipRule="evenodd"
              d="M7.3 6.2h1.65l2 4.85H9.3l-.33-.88H7.22l-.33.88H5.3L7.3 6.2Zm.82 1.48-.5 1.38h1l-.5-1.38Zm3.45-1.48h1.8l.85 2.85.85-2.85h1.8v4.85h-1.25V7.9l-.95 3.15h-.9l-.95-3.15v3.15h-1.25V6.2Z"
            />
            <path
              fill="#FFFFFF"
              d="M6.45 12.9h4.15v1.1H7.82v.75h2.55v1.05H7.82v.8h2.78v1.1H6.45v-4.8Zm5.1 0h1.58l1.12 1.52 1.12-1.52h1.58l-1.88 2.35 1.98 2.45h-1.6l-1.2-1.58-1.2 1.58h-1.6l1.98-2.45-1.88-2.35Z"
            />
          </g>
        </svg>
      );

    case 'jcb':
      return (
        <svg
          viewBox="0 0 24 24"
          className={`${sizeClass} shrink-0 ${className}`}
          aria-hidden="true"
        >
          <rect
            x="1"
            y="2.5"
            width="22"
            height="19"
            rx="4.2"
            fill="#FFFFFF"
            stroke="#DDE1EA"
            strokeWidth="1"
          />
          <path
            d="M3.6 7.5a2.2 2.2 0 0 1 2.2-2.2h2.75v11.2a2.2 2.2 0 0 1-2.2 2.2H3.6V7.5Z"
            fill="#0E4C96"
          />
          <path
            d="M6.75 9.1h1.1v4.1c0 1.05-.65 1.65-1.65 1.65-.7 0-1.26-.32-1.56-.82l.78-.7c.18.26.42.42.7.42.4 0 .63-.22.63-.64V9.1Z"
            fill="#FFFFFF"
          />
          <path
            d="M9.55 7.5a2.2 2.2 0 0 1 2.2-2.2h2.7v11.2a2.2 2.2 0 0 1-2.2 2.2h-2.7V7.5Z"
            fill="#C4161C"
          />
          <path
            d="M12.35 9.05c.65 0 1.15.24 1.5.68l-.78.78c-.22-.24-.44-.36-.72-.36-.6 0-1.02.62-1.02 1.65s.42 1.65 1.02 1.65c.28 0 .5-.14.72-.38l.78.78c-.36.44-.86.7-1.5.7-1.22 0-2.12-1.08-2.12-2.75s.9-2.75 2.12-2.75Z"
            fill="#FFFFFF"
          />
          <path
            d="M15.45 7.5a2.2 2.2 0 0 1 2.2-2.2h2.75v11.2a2.2 2.2 0 0 1-2.2 2.2h-2.75V7.5Z"
            fill="#007B40"
          />
          <path
            fill="#FFFFFF"
            fillRule="evenodd"
            clipRule="evenodd"
            d="M16.55 9.1h1.75c.9 0 1.45.5 1.45 1.25 0 .54-.26.92-.68 1.1.5.16.8.6.8 1.2 0 .86-.6 1.45-1.55 1.45h-1.77V9.1Zm1.05 1v1.04h.62c.34 0 .55-.18.55-.52s-.21-.52-.55-.52h-.62Zm0 1.98v1.1h.68c.38 0 .6-.2.6-.55s-.22-.55-.6-.55h-.68Z"
          />
        </svg>
      );

    case 'apple-pay':
      return (
        <svg
          viewBox="0 0 24 24"
          className={`${sizeClass} shrink-0 ${className}`}
          aria-hidden="true"
        >
          <rect x="1" y="2.5" width="22" height="19" rx="4.2" fill="#1C1C1E" />
          <g transform="translate(2.4 1.8) scale(0.8)">
            <path
              fill="#FFFFFF"
              d="M16.914 13.082c-.032-2.316 1.89-3.428 1.975-3.483-1.077-1.573-2.756-1.787-3.344-1.811-1.424-.144-2.778.835-3.5.835-.722 0-1.836-.813-3.014-.792-1.549.023-2.975.9-3.768 2.284-1.609 2.787-.412 6.903 1.144 9.162.759 1.1 1.662 2.333 2.85 2.289 1.144-.044 1.574-.698 2.955-.698 1.381 0 1.767.698 2.972.677 1.222-.022 1.996-1.118 2.744-2.222.864-1.264 1.218-2.486 1.237-2.55-.027-.012-2.373-.91-2.403-3.601zM14.93 7.054c.64-.777 1.071-1.855.954-2.933-.923.038-2.043.615-2.706 1.392-.591.685-1.108 1.783-.969 2.85 1.031.08 2.081-.512 2.721-1.309z"
            />
          </g>
        </svg>
      );

    case 'google-pay':
      return (
        <svg
          viewBox="0 0 24 24"
          className={`${sizeClass} shrink-0 ${className}`}
          aria-hidden="true"
        >
          <rect
            x="1"
            y="2.5"
            width="22"
            height="19"
            rx="4.2"
            fill="#FFFFFF"
            stroke="#DFE3EC"
            strokeWidth="1"
          />
          <path
            d="M17.6 12.15c0-.42-.04-.82-.11-1.2H12v2.28h3.14a2.69 2.69 0 0 1-1.16 1.76v1.46h1.88c1.1-1.01 1.74-2.5 1.74-4.3Z"
            fill="#4285F4"
          />
          <path
            d="M12 17.85c1.58 0 2.9-.52 3.86-1.4l-1.88-1.46c-.52.35-1.19.56-1.98.56-1.52 0-2.81-1.03-3.27-2.41H6.79v1.51a5.84 5.84 0 0 0 5.21 3.2Z"
            fill="#34A853"
          />
          <path
            d="M8.73 13.14a3.5 3.5 0 0 1 0-2.28V9.35H6.79a5.85 5.85 0 0 0 0 5.3l1.94-1.51Z"
            fill="#FBBC05"
          />
          <path
            d="M12 8.45c.86 0 1.63.3 2.24.88l1.68-1.68C14.89 6.69 13.57 6.15 12 6.15a5.84 5.84 0 0 0-5.21 3.2l1.94 1.51c.46-1.38 1.75-2.41 3.27-2.41Z"
            fill="#EA4335"
          />
        </svg>
      );

    case 'paypal':
      return (
        <svg
          viewBox="0 0 24 24"
          className={`${sizeClass} shrink-0 ${className}`}
          aria-hidden="true"
        >
          <rect
            x="1"
            y="1"
            width="22"
            height="22"
            rx="5.5"
            fill="#F4F8FD"
            stroke="#D4E3F5"
            strokeWidth="1"
          />
          <g transform="translate(1.8 1.0) scale(0.76)">
            <path
              fill="#002991"
              d="M19.33 5.34c-.75-.43-1.7-.68-2.85-.68H9.37a1.05 1.05 0 0 0-1.04.89L5.2 21.05a.53.53 0 0 0 .52.61h3.76a.79.79 0 0 0 .78-.67l.58-3.76.08-.49a1.05 1.05 0 0 1 1.04-.89h2.33c3.56 0 6.35-1.44 7.17-5.56.36-1.81.16-3.15-.81-4.14-.54-.56-1.28-.96-2.28-1.26Z"
            />
            <path
              fill="#008CFF"
              d="M17.13 7.84c-.82 4.12-3.61 5.56-7.17 5.56H9.41a.8.8 0 0 0-.79.67l-1.5 9.71a.4.4 0 0 0 .4.46h3.11a1.05 1.05 0 0 0 1.04-.89l.32-2.07.06-.35a1.05 1.05 0 0 1 1.04-.89h1.56c3.12 0 5.56-1.27 6.27-4.88.32-1.61.16-2.8-.6-3.72-.51-.62-1.21-1.06-2.1-1.39-.4-.15-.85-.27-1.35-.35Z"
            />
          </g>
        </svg>
      );

    case 'line-pay':
      return (
        <svg
          viewBox="0 0 24 24"
          className={`${sizeClass} shrink-0 ${className}`}
          aria-hidden="true"
        >
          <rect x="1" y="1" width="22" height="22" rx="5.5" fill="#06C755" />
          <g transform="translate(2.4 2.4) scale(0.8)">
            <path
              fill="#FFFFFF"
              d="M19.365 9.863c.349 0 .63.285.63.631 0 .345-.281.63-.63.63H17.3v1.18h2.065c.349 0 .63.285.63.63 0 .346-.281.631-.63.631H16.67a.632.632 0 0 1-.63-.631V8.602c0-.346.282-.63.63-.63h2.695c.349 0 .63.284.63.63 0 .345-.281.63-.63.63H17.3v1.031zM4.698 9.232a.632.632 0 0 0-.63-.63h-1.4c-.349 0-.63.284-.63.63v3.072c0 .346.281.631.63.631h1.4a.632.632 0 0 0 .63-.631V9.232zM6.93 8.602c.349 0 .63.284.63.63v2.441l1.838-2.58a.636.636 0 0 1 .521-.291c.349 0 .63.284.63.63v3.072c0 .346-.281.631-.63.631-.349 0-.63-.285-.63-.631V10.15l-1.838 2.58a.634.634 0 0 1-.521.291.632.632 0 0 1-.63-.631V9.232c0-.346.282-.63.63-.63zm7.53 0c.349 0 .63.284.63.63v3.072c0 .346-.281.631-.63.631h-2.065a.632.632 0 0 1-.63-.631V9.232c0-.346.282-.63.63-.63zm-.63 1.261h-1.435v1.81h1.435zM12 2C6.477 2 2 6.145 2 11.266c0 2.825 1.34 5.352 3.435 7.037-.179.99-.718 2.628-.823 3.033-.122.482.176.475.369.345.234-.156 3.018-2.054 4.148-2.853C10.02 19.083 10.985 19.23 12 19.23c5.523 0 10-4.145 10-9.264S17.523 2 12 2z"
            />
          </g>
        </svg>
      );

    case 'alipay':
      return (
        <svg
          viewBox="0 0 24 24"
          className={`${sizeClass} shrink-0 ${className}`}
          aria-hidden="true"
        >
          <rect x="1" y="1" width="22" height="22" rx="5.5" fill="#FFFFFF" />
          <g transform="translate(1 1) scale(0.916)">
            <path
              fill="#1677FF"
              d="M19.695 15.07c3.426 1.158 4.203 1.22 4.203 1.22V3.846c0-2.124-1.705-3.845-3.81-3.845H3.914C1.808.001.102 1.722.102 3.846v16.31c0 2.123 1.706 3.845 3.813 3.845h16.173c2.105 0 3.81-1.722 3.81-3.845v-.157s-6.19-2.602-9.315-4.119c-2.096 2.602-4.8 4.181-7.607 4.181-4.75 0-6.361-4.19-4.112-6.949.49-.602 1.324-1.175 2.617-1.497 2.025-.502 5.247.313 8.266 1.317a16.796 16.796 0 0 0 1.341-3.302H5.781v-.952h4.799V6.975H4.77v-.953h5.81V3.591s0-.409.411-.409h2.347v2.84h5.744v.951h-5.744v1.704h4.69a19.453 19.453 0 0 1-1.986 5.06c1.424.52 2.702 1.011 3.654 1.333m-13.81-2.032c-.596.06-1.71.325-2.321.869-1.83 1.608-.735 4.55 2.968 4.55 2.151 0 4.301-1.388 5.99-3.61-2.403-1.182-4.438-2.028-6.637-1.809"
            />
          </g>
        </svg>
      );

    case 'wechat-pay':
      return (
        <svg
          viewBox="0 0 24 24"
          className={`${sizeClass} shrink-0 ${className}`}
          aria-hidden="true"
        >
          <rect x="1" y="1" width="22" height="22" rx="5.5" fill="#07C160" />
          <g transform="translate(2.6 2.6) scale(0.78)">
            <path
              fill="#FFFFFF"
              d="M8.691 2.188C3.891 2.188 0 5.476 0 9.53c0 2.212 1.17 4.203 3.002 5.55a.59.59 0 0 1 .213.665l-.39 1.48c-.019.07-.048.141-.048.213 0 .163.13.295.29.295a.326.326 0 0 0 .167-.054l1.903-1.114a.864.864 0 0 1 .717-.098 10.16 10.16 0 0 0 2.837.403c.276 0 .543-.027.811-.05-.857-2.578.157-4.972 1.932-6.446 1.703-1.415 3.882-1.98 5.853-1.838-.576-3.583-4.196-6.348-8.596-6.348zM5.785 5.991c.642 0 1.162.529 1.162 1.18a1.17 1.17 0 0 1-1.162 1.178A1.17 1.17 0 0 1 4.623 7.17c0-.651.52-1.18 1.162-1.18zm5.813 0c.642 0 1.162.529 1.162 1.18a1.17 1.17 0 0 1-1.162 1.178 1.17 1.17 0 0 1-1.162-1.178c0-.651.52-1.18 1.162-1.18zm5.34 2.867c-1.797-.052-3.746.512-5.28 1.786-1.72 1.428-2.687 3.72-1.78 6.22.942 2.453 3.666 4.229 6.884 4.229.826 0 1.622-.12 2.361-.336a.722.722 0 0 1 .598.082l1.584.926a.272.272 0 0 0 .14.047c.134 0 .24-.111.24-.247 0-.06-.023-.12-.038-.177l-.327-1.233a.582.582 0 0 1-.023-.156.49.49 0 0 1 .201-.398C23.024 18.48 24 16.82 24 14.98c0-3.21-2.931-5.837-6.656-6.088V8.89c-.135-.01-.27-.027-.407-.03zm-2.53 3.274c.535 0 .969.44.969.982a.976.976 0 0 1-.969.983.976.976 0 0 1-.969-.983c0-.542.434-.982.97-.982zm4.844 0c.535 0 .969.44.969.982a.976.976 0 0 1-.969.983.976.976 0 0 1-.969-.983c0-.542.434-.982.969-.982z"
            />
          </g>
        </svg>
      );

    case 'grabpay':
      return (
        <svg
          viewBox="0 0 24 24"
          className={`${sizeClass} shrink-0 ${className}`}
          aria-hidden="true"
        >
          <rect x="1" y="1" width="22" height="22" rx="5.5" fill="#00B14F" />
          <path
            d="M16.25 8.6a5.45 5.45 0 1 0 .85 4h-4.4"
            stroke="#FFFFFF"
            strokeWidth="3.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <path
            d="M16.25 8.6a5.45 5.45 0 1 0 .85 4h-4.4"
            stroke="#00B14F"
            strokeWidth="1.05"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </svg>
      );

    case 'kbzpay':
      return (
        <svg
          viewBox="0 0 24 24"
          className={`${sizeClass} shrink-0 ${className}`}
          aria-hidden="true"
        >
          <rect x="1" y="1" width="22" height="22" rx="5.5" fill="#0E4D92" />
          <path
            d="M7.4 6.2v11.6"
            stroke="#FFFFFF"
            strokeWidth="2.45"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M16.4 6.2 9.8 12l6.6 5.8"
            stroke="#4EC0E0"
            strokeWidth="2.45"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </svg>
      );

    case 'wavepay':
      return (
        <svg
          viewBox="0 0 24 24"
          className={`${sizeClass} shrink-0 ${className}`}
          aria-hidden="true"
        >
          <rect x="1" y="1" width="22" height="22" rx="5.5" fill="#FFE600" />
          <path
            d="M5.4 8.6 8.15 15.6l2.45-4.95L13.15 15.6 15.9 8.6"
            stroke="#0077C8"
            strokeWidth="2.25"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          <path
            d="M16.75 14.3c.85.55 1.65.55 2.4 0"
            stroke="#00A0DF"
            strokeWidth="2"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      );

    case 'cash':
      return (
        <svg
          viewBox="0 0 24 24"
          className={`${sizeClass} shrink-0 ${className}`}
          aria-hidden="true"
        >
          <rect x="1.5" y="4.5" width="21" height="15" rx="4" fill="#F4EDE1" stroke="#CFC1AB" strokeWidth="1.2" />
          <rect x="4" y="7" width="16" height="10" rx="2.2" fill="none" stroke="#857560" strokeWidth="1.2" />
          <circle cx="12" cy="12" r="2.7" fill="#D9C7AC" stroke="#6E604E" strokeWidth="1.3" />
          <circle cx="6.6" cy="12" r="0.85" fill="#857560" />
          <circle cx="17.4" cy="12" r="0.85" fill="#857560" />
        </svg>
      );

    case 'card':
      return (
        <svg
          viewBox="0 0 24 24"
          className={`${sizeClass} shrink-0 ${className}`}
          aria-hidden="true"
        >
          <rect x="1.5" y="4.25" width="21" height="15.5" rx="4" fill="#E5F0FC" stroke="#A9C6EB" strokeWidth="1.2" />
          <rect x="1.5" y="7.5" width="21" height="3" fill="#386396" />
          <rect x="4.5" y="12.5" width="4.2" height="3.2" rx="0.9" fill="#E6C687" stroke="#B89450" strokeWidth="0.8" />
          <path d="M11.5 14.5h6.5" stroke="#5E84B2" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );

    case 'debit':
      return (
        <svg
          viewBox="0 0 24 24"
          className={`${sizeClass} shrink-0 ${className}`}
          aria-hidden="true"
        >
          <rect x="1.5" y="4.25" width="21" height="15.5" rx="4" fill="#EEE9FA" stroke="#C9B9E8" strokeWidth="1.2" />
          <rect x="4.5" y="8" width="4.4" height="3.4" rx="1" fill="#C9B9E8" stroke="#69529E" strokeWidth="0.9" />
          <path d="M16.2 8.2a3.2 3.2 0 0 1 0 3.6M18.3 7.1a5 5 0 0 1 0 5.8" stroke="#69529E" strokeWidth="1.4" strokeLinecap="round" fill="none" />
          <path d="M4.5 15.25h8.5" stroke="#69529E" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );

    case 'bank':
      return (
        <svg
          viewBox="0 0 24 24"
          className={`${sizeClass} shrink-0 ${className}`}
          aria-hidden="true"
        >
          <rect x="1.5" y="2" width="21" height="20" rx="5" fill="#E5F0FC" stroke="#BBD3F0" strokeWidth="1.2" />
          <path d="M12 5.2 5.5 9h13L12 5.2Z" fill="#BBD3F0" stroke="#386396" strokeWidth="1.35" strokeLinejoin="round" />
          <path d="M7.75 11.2v5M12 11.2v5M16.25 11.2v5M5.5 17.75h13" stroke="#386396" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );

    case 'other':
    default:
      return (
        <svg
          viewBox="0 0 24 24"
          className={`${sizeClass} shrink-0 ${className}`}
          aria-hidden="true"
        >
          <rect x="1.5" y="2" width="21" height="20" rx="5" fill="#FCE8F0" stroke="#EABFD0" strokeWidth="1.2" />
          <circle cx="7.75" cy="12" r="1.4" fill="#8E4865" />
          <circle cx="12" cy="12" r="1.4" fill="#8E4865" />
          <circle cx="16.25" cy="12" r="1.4" fill="#8E4865" />
        </svg>
      );
  }
};
