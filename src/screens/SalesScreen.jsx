import { useState } from 'react'
import { useT } from '../i18n'
import { formatUsd, formatRiel } from '../utils/money'
import { summarize, topProducts, vsYesterday, startOfDay, profit, byHour, byCategory, byCashier, zReport, netCents } from '../utils/stats'
import { salesToCsv } from '../utils/csv'
import { downloadText } from '../utils/download'
import { shopInfo } from '../utils/receipt'
import Icon from '../components/Icon'
import { Avatar } from '../components/Avatar'
import EmptyState from '../components/EmptyState'
import SalesChart from '../components/SalesChart'
import ReceiptModal from '../components/ReceiptModal'
import ExpenseModal from '../components/ExpenseModal'
import ZReportModal from '../components/ZReportModal'
import { useExpenses } from '../hooks/useExpenses'

const PERIODS = { today: 1, 7: 7, 30: 30 }

export default function SalesScreen({ recent, settings, isOwner, exportAll, allSales, voidSale, refundSale, user }) {
  const { t } = useT()
  const [note, setNote] = useState('')
  const [open, setOpen] = useState(null) // sale shown as receipt
  const [period, setPeriod] = useState('today')
  const [tool, setTool] = useState(null) // 'expenses' | 'z'

  const flash = (m) => { setNote(m); setTimeout(() => setNote(''), 2000) }

  async function doExport() {
    downloadText('pos-backup-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify(await exportAll(), null, 2))
    flash(t('exported'))
  }
  async function doCsv() {
    downloadText('pos-sales-' + new Date().toISOString().slice(0, 10) + '.csv', salesToCsv(await allSales()), 'text/csv')
    flash(t('exported'))
  }
  async function doVoid(sale) {
    setOpen(await voidSale(sale.id, user))
  }
  async function doRefund(picks) {
    setOpen(await refundSale(open.id, picks, user))
  }

  const rate = settings.rate
  const days = PERIODS[period]
  const periodSales = recent.filter((s) => s.createdAt >= startOfDay(days - 1))
  const { expenses, addExpense, removeExpense } = useExpenses(startOfDay(days - 1))
  const sum = summarize(periodSales)
  const prof = profit(periodSales, expenses)
  const hours = byHour(periodSales)
  const hourMax = Math.max(...hours.map((h) => h.cents), 1)
  const cats = byCategory(periodSales)
  const cashiers = byCashier(periodSales)
  const trend = vsYesterday(recent)
  const best = topProducts(periodSales, 5)
  const bestMax = Math.max(...best.map((b) => b.qty), 1)
  const cashPct = sum.totalCents ? Math.round((sum.cashCents / sum.totalCents) * 100) : 0
  const heroLabel = period === 'today' ? t('todayTotal') : period === '7' ? t('last7') : t('last30')

  return (
    <div className="screen-body pad">
      <div className="seg periods">
        {[['today', t('today')], ['7', t('days7')], ['30', t('days30')]].map(([k, label]) => (
          <button key={k} className={period === k ? 'on' : ''} onClick={() => setPeriod(k)}>{label}</button>
        ))}
      </div>

      <div className="sum">
        <div className="sum-top">
          <small>{heroLabel}</small>
          {period === 'today' && trend.pct !== null && (
            <span className={'trend ' + (trend.pct >= 0 ? 'up' : 'down')}>
              <Icon name={trend.pct >= 0 ? 'trend' : 'trendDown'} size={14} /> {trend.pct > 0 ? '+' : ''}{trend.pct}% <em>{t('vsYesterday')}</em>
            </span>
          )}
        </div>
        <div className="big">{formatUsd(sum.totalCents)}</div>
        <div className="sum-sub">{formatRiel(sum.totalCents, rate)}</div>
      </div>

      <div className="kpis">
        <div className="kpi"><Icon name="receipt" size={18} /><b>{sum.bills}</b><span>{t('bills')}</span></div>
        <div className="kpi"><Icon name="wallet" size={18} /><b>{formatUsd(sum.avgCents)}</b><span>{t('avgBill')}</span></div>
        <div className="kpi"><Icon name="layers" size={18} /><b>{sum.items}</b><span>{t('itemsSold')}</span></div>
      </div>

      {isOwner && (
        <>
          <div className="card">
            <div className="card-title">{period === '30' ? t('last30') : t('last7')}</div>
            <SalesChart sales={recent} days={period === '30' ? 30 : 7} />
          </div>

          {best.length > 0 && (
            <div className="card">
              <div className="card-title">{t('topProducts')}</div>
              {best.map((b, i) => (
                <div className="rank" key={b.name}>
                  <span className="rank-n">{i + 1}</span>
                  <Avatar name={b.name} size={34} />
                  <div className="rank-main">
                    <div className="rank-row"><span className="t">{b.name}</span><span className="muted">×{b.qty} · {formatUsd(b.cents)}</span></div>
                    <div className="bar"><i style={{ width: (b.qty / bestMax) * 100 + '%' }} /></div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="card">
            <div className="card-title">{t('profit')}</div>
            <div className="txrow"><span>{t('revenue')}</span><b>{formatUsd(prof.revenueCents)}</b></div>
            <div className="txrow"><span>{t('costOfGoods')}</span><b>-{formatUsd(prof.costCents)}</b></div>
            <div className="txrow"><span>{t('expenses')}</span><b>-{formatUsd(prof.expenseCents)}</b></div>
            <div className="txrow strong"><span>{t('netProfit')}</span><b className={prof.profitCents < 0 ? 'err' : 'okmsg'}>{formatUsd(prof.profitCents)}</b></div>
            {prof.unknownCost > 0 && <p className="muted">{prof.unknownCost} {t('unknownCost')}</p>}
            <div className="row" style={{ marginTop: 8 }}>
              <button className="btn ghost" onClick={() => setTool('expenses')}><Icon name="wallet" size={18} /> {t('addExpense')}</button>
              <button className="btn ghost" onClick={() => setTool('z')}><Icon name="receipt" size={18} /> {t('zReport')}</button>
            </div>
          </div>

          {sum.bills > 0 && (
            <div className="card">
              <div className="card-title">{t('byHour')}</div>
              <div className="hours" role="img" aria-label={t('byHour')}>
                {hours.map((h) => <i key={h.hour} title={`${h.hour}:00 ${formatUsd(h.cents)}`} style={{ height: Math.max(h.cents / hourMax * 100, h.cents ? 6 : 2) + '%' }} />)}
              </div>
              <div className="hours-axis"><span>0</span><span>6</span><span>12</span><span>18</span><span>23</span></div>
            </div>
          )}
          {cats.length > 0 && (
            <div className="card">
              <div className="card-title">{t('byCategory')}</div>
              {cats.slice(0, 8).map((c) => <div className="txrow" key={c.name}><span>{c.name === '-' ? t('custom') : c.name} <em className="muted">×{c.qty}</em></span><b>{formatUsd(c.cents)}</b></div>)}
            </div>
          )}
          {cashiers.length > 1 && (
            <div className="card">
              <div className="card-title">{t('byCashier')}</div>
              {cashiers.map((c) => <div className="txrow" key={c.name}><span>{c.name} <em className="muted">{c.bills} {t('bills')}</em></span><b>{formatUsd(c.cents)}</b></div>)}
            </div>
          )}

          {sum.totalCents > 0 && (
            <div className="card">
              <div className="card-title">{t('paymentMix')}</div>
              <div className="mix"><i style={{ width: cashPct + '%' }} /></div>
              <div className="mix-legend">
                <span><i className="dot cash" /> {t('cashShort')} {formatUsd(sum.cashCents)}</span>
                <span><i className="dot qr" /> KHQR {formatUsd(sum.khqrCents)}</span>
                {sum.creditCents > 0 && <span>{t('creditShort')} {formatUsd(sum.creditCents)}</span>}
              </div>
            </div>
          )}
        </>
      )}

      <h3 className="section-title">{t('transactions')}</h3>
      {periodSales.length === 0 && <EmptyState icon="receipt" title={t('noSales')} hint={t('noSalesHint')} />}
      {periodSales.slice(0, 100).map((s) => {
        const d = new Date(s.createdAt)
        const when = (period === 'today' ? '' : `${d.getDate()}/${d.getMonth() + 1} `) + d.toTimeString().slice(0, 5)
        return (
          <button className={'item rowbtn' + (s.voided ? ' voided' : '')} key={s.id} onClick={() => setOpen(s)}>
            <span className={'txn-ico ' + (s.voided ? 'void' : s.method === 'khqr' ? 'qr' : 'cash')}>
              <Icon name={s.voided ? 'x' : s.method === 'khqr' ? 'qr' : 'cash'} size={20} />
            </span>
            <div className="grow">
              <div className="t">#{s.id} <span className="muted">· {when}{s.cashierName ? ` · ${s.cashierName}` : ''}</span> {s.voided && <em className="tag void">{t('voided')}</em>}</div>
              <div className="s ellipsis">{s.items.map((i) => `${i.name} ×${i.qty}`).join(', ')}</div>
            </div>
            <div className="t amt">{formatUsd(s.voided ? s.totalCents : netCents(s))}</div>
          </button>
        )
      })}
      {isOwner && (
        <div className="row" style={{ marginTop: 12 }}>
          <button className="btn ghost" onClick={doExport}><Icon name="download" size={18} /> {note || 'JSON'}</button>
          <button className="btn ghost" onClick={doCsv}><Icon name="download" size={18} /> CSV</button>
        </div>
      )}
      {tool === 'expenses' && <ExpenseModal expenses={expenses} onAdd={(e) => addExpense(e, user)} onRemove={(id) => removeExpense(id, user)} onClose={() => setTool(null)} />}
      {tool === 'z' && <ZReportModal z={zReport(recent.filter((x) => x.createdAt >= startOfDay(0)), expenses.filter((e) => e.createdAt >= startOfDay(0)))} shopName={settings.shopName} settings={settings} onClose={() => setTool(null)} />}
      {open && (
        <ReceiptModal
          sale={open} rate={rate} settings={settings} shop={shopInfo(settings)}
          onVoid={isOwner ? doVoid : undefined} onRefund={isOwner ? doRefund : undefined} onClose={() => setOpen(null)}
        />
      )}
    </div>
  )
}
