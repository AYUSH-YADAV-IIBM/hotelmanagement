import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import QRCode from 'qrcode';
import { Download, ExternalLink, Trash2 } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';

export function QRTableCard({ table, onDelete }) {
  const [qrUrl, setQrUrl] = useState('');
  const targetUrl = table.qrToken
    ? `${window.location.origin}/qr?token=${encodeURIComponent(table.qrToken)}`
    : `${window.location.origin}/qr?table=${encodeURIComponent(table.code)}`;

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(targetUrl, {
      width: 240,
      margin: 2,
      color: { dark: '#292724', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setQrUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [targetUrl]);

  const handleDownload = () => {
    if (!qrUrl) return;
    const link = document.createElement('a');
    link.href = qrUrl;
    link.download = `nirmal-table-${table.code}.png`;
    link.click();
  };

  return (
    <Card className="flex flex-col items-center p-5 text-center">
      <div className="flex w-full items-center justify-between">
        <Badge tone={table.status === 'Available' ? 'emerald' : 'orange'}>
          {table.status}
        </Badge>
        <button
          type="button"
          onClick={() => onDelete(table.id)}
          className="text-[#6C655B] hover:text-rose-600 cursor-pointer"
          aria-label={`Delete table ${table.code}`}
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {qrUrl ? (
        <img
          src={qrUrl}
          alt={`QR code for Table ${table.code}`}
          className="mt-3 h-36 w-36 rounded-xl border border-[#292724]/10 bg-white p-1"
        />
      ) : (
        <div className="mt-3 flex h-36 w-36 items-center justify-center rounded-xl bg-[#F5EBDD] text-xs text-[#6C655B]">
          Generating QR...
        </div>
      )}

      <p className="mt-3 font-display text-lg font-bold text-[#292724]">Table {table.code}</p>
      <p className="text-xs text-[#6C655B]">{table.seats} seats</p>

      <div className="mt-4 flex w-full gap-2">
        <Button variant="primary" size="sm" className="flex-1" onClick={handleDownload}>
          <Download className="h-3.5 w-3.5" />
          Download
        </Button>
        <Link to={table.qrToken ? `/qr?token=${encodeURIComponent(table.qrToken)}` : `/qr?table=${table.code}`}>
          <Button variant="outline" size="sm" aria-label={`Open Table ${table.code}`}>
            <ExternalLink className="h-3.5 w-3.5" />
          </Button>
        </Link>
      </div>
    </Card>
  );
}
