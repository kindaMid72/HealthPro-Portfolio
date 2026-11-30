'use client';

import { useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import SocialIcon from '@/components/SocialIcon';
import { Button } from '@/components/admin/Button';
import Card from '@/components/admin/Card';
import { SelectField, TextField } from '@/components/admin/Field';
import {
  detectSocialPlatformFromUrl,
  getSocialPlatformMeta,
  isSocialPlatform,
  SOCIAL_LIMITS,
  SOCIAL_PLATFORMS,
  type SocialAccount,
  type SocialPlatform,
} from '@/lib/social';

interface SocialLinksEditorProps {
  value: SocialAccount[];
  onChange: (next: SocialAccount[]) => void;
}

export default function SocialLinksEditor({ value, onChange }: SocialLinksEditorProps) {
  const nextKeyRef = useRef(value.length);
  const [rowKeys, setRowKeys] = useState<string[]>(() =>
    value.map((_, i) => `social-${i}`),
  );
  const touchedPlatformsRef = useRef<Set<string>>(new Set());

  function addAccount() {
    if (value.length >= SOCIAL_LIMITS.maxAccounts) return;
    const key = `social-${nextKeyRef.current++}`;
    setRowKeys((prev) => [...prev, key]);
    onChange([...value, { platform: 'instagram', label: '', url: '' }]);
  }

  function removeAccount(index: number) {
    const key = rowKeys[index];
    if (key) {
      touchedPlatformsRef.current.delete(key);
    }
    setRowKeys((prev) => prev.filter((_, i) => i !== index));
    onChange(value.filter((_, i) => i !== index));
  }

  function moveAccount(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= value.length) return;

    setRowKeys((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      if (moved !== undefined) copy.splice(target, 0, moved);
      return copy;
    });

    const next = [...value];
    const [movedItem] = next.splice(index, 1);
    if (movedItem) next.splice(target, 0, movedItem);
    onChange(next);
  }

  function handlePlatformChange(index: number, rawPlatform: string) {
    if (!isSocialPlatform(rawPlatform)) return;
    const key = rowKeys[index];
    if (key) {
      touchedPlatformsRef.current.add(key);
    }
    const next = value.map((item, i) =>
      i === index ? { ...item, platform: rawPlatform as SocialPlatform } : item,
    );
    onChange(next);
  }

  function handleUrlChange(index: number, newUrl: string) {
    const key = rowKeys[index];
    const manuallyChosen = key ? touchedPlatformsRef.current.has(key) : false;
    const detected = !manuallyChosen ? detectSocialPlatformFromUrl(newUrl) : null;

    const next = value.map((item, i) =>
      i === index
        ? {
            ...item,
            url: newUrl,
            platform: detected ?? item.platform,
          }
        : item,
    );
    onChange(next);
  }

  function handleLabelChange(index: number, newLabel: string) {
    const next = value.map((item, i) =>
      i === index ? { ...item, label: newLabel } : item,
    );
    onChange(next);
  }

  return (
    <div id="media-sosial">
      <Card
        title="Media sosial"
        description="Tambahkan akun media sosial resmi. Anda dapat menambahkan lebih dari satu akun untuk aplikasi yang sama; ikon aplikasi akan tampil otomatis di halaman publik."
        actions={
          <span className="rounded-full bg-primary-tint px-2.5 py-0.5 text-xs font-semibold text-primary">
            {value.length}/{SOCIAL_LIMITS.maxAccounts} akun
          </span>
        }
      >
        {value.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border-strong bg-bg/50 p-5 text-center text-sm text-text-muted">
            Belum ada akun media sosial yang ditambahkan.
          </div>
        ) : (
          <ol className="space-y-3">
            {value.map((acc, index) => {
              const meta = getSocialPlatformMeta(acc.platform);
              const key = rowKeys[index] ?? `fallback-${index}`;
              return (
                <li
                  key={key}
                  className="rounded-xl border border-border bg-bg/60 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-tint text-primary"
                      >
                        <SocialIcon platform={acc.platform} size={18} />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-text-heading">
                          Akun #{index + 1}
                        </p>
                        <p className="text-xs text-text-muted">{meta.label}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={index === 0}
                        onClick={() => moveAccount(index, -1)}
                        aria-label={`Pindahkan akun #${index + 1} ke atas`}
                        title="Naikkan urutan"
                        className="min-h-9 min-w-9 px-2"
                      >
                        <ArrowUp size={15} aria-hidden="true" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={index === value.length - 1}
                        onClick={() => moveAccount(index, 1)}
                        aria-label={`Pindahkan akun #${index + 1} ke bawah`}
                        title="Turunkan urutan"
                        className="min-h-9 min-w-9 px-2"
                      >
                        <ArrowDown size={15} aria-hidden="true" />
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => removeAccount(index)}
                        aria-label={`Hapus akun #${index + 1}`}
                        title="Hapus akun"
                        className="min-h-9 min-w-9 px-2"
                      >
                        <Trash2 size={15} aria-hidden="true" />
                      </Button>
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-12">
                    <div className="sm:col-span-4">
                      <SelectField
                        label="Aplikasi / Platform"
                        value={acc.platform}
                        onChange={(e) => handlePlatformChange(index, e.target.value)}
                      >
                        {SOCIAL_PLATFORMS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </SelectField>
                    </div>
                    <div className="sm:col-span-8">
                      <TextField
                        label="URL akun"
                        type="url"
                        required
                        maxLength={SOCIAL_LIMITS.maxUrlLength}
                        value={acc.url}
                        placeholder={meta.placeholder}
                        onChange={(e) => handleUrlChange(index, e.target.value)}
                      />
                    </div>
                    <div className="sm:col-span-12">
                      <TextField
                        label="Label / nama akun (opsional)"
                        maxLength={SOCIAL_LIMITS.maxLabelLength}
                        value={acc.label}
                        placeholder="Contoh: @dr.yuliana atau Klinik Simpang"
                        hint="Membantu membedakan jika ada lebih dari satu akun pada aplikasi yang sama. Kosongkan untuk otomatis dari URL."
                        onChange={(e) => handleLabelChange(index, e.target.value)}
                      />
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}

        <div className="mt-4">
          <Button
            variant="secondary"
            size="sm"
            icon={<Plus size={16} aria-hidden="true" />}
            disabled={value.length >= SOCIAL_LIMITS.maxAccounts}
            onClick={addAccount}
          >
            Tambah akun media sosial
          </Button>
        </div>
      </Card>
    </div>
  );
}
