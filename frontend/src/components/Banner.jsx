import React from 'react';

export default function Banner({ children, good = false }) {
  return <p role={good ? 'status' : 'alert'} className={good ? 'banner success' : 'banner'}>{children}</p>;
}
