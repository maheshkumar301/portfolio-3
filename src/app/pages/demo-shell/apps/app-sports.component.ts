import { Component, OnDestroy, OnInit, computed, signal } from '@angular/core';

type SportKind = 'ALL' | 'SOCCER' | 'BASEBALL' | 'BASKETBALL';
type PickSide = 'A' | 'DRAW' | 'B';

interface MatchFixture {
  id: string;
  sport: Exclude<SportKind, 'ALL'>;
  icon: string;
  league: string;
  venue: string;
  periodLabel: string;
  secondsElapsed: number;
  teamA: string;
  teamB: string;
  scoreA: number;
  scoreB: number;
  oddsA: number;
  oddsDraw: number | null;
  oddsB: number;
  status: 'LIVE' | 'SUSPENDED' | 'FINAL';
}

interface PlacedBet {
  id: string;
  matchId: string;
  pickSide: PickSide;
  label: string;
  pickText: string;
  odds: number;
  stake: number;
  potential: number;
  status: 'ACTIVE' | 'WON' | 'LOST';
}

@Component({
  selector: 'app-live-sports',
  template: `
    <div class="sports-shell">
      <div class="top-bar">
        <div class="tabs">
          <button type="button" class="tab" [class.on]="viewMode() === 'play'" (click)="viewMode.set('play')">
            🏟️ Live Matches &amp; Bet Slip
          </button>
          <button type="button" class="tab" [class.on]="viewMode() === 'admin'" (click)="viewMode.set('admin')">
            ⚙️ Admin Odds &amp; Market Locks
          </button>
        </div>

        <div class="wallet-bar">
          @if (lastPayout() > 0) {
            <span class="win-burst">+{{ lastPayout() }} 🪙 WON!</span>
          }
          <span class="wallet-pill">🪙 Wallet: <b>{{ coins() }}</b> Coins</span>
          <button type="button" class="btn-outline" (click)="addFreeCoins()">+500 Free Coins</button>
        </div>
      </div>

      @if (viewMode() === 'play') {
        <div class="sport-filters">
          @for (f of ['ALL', 'SOCCER', 'BASEBALL', 'BASKETBALL']; track f) {
            <button type="button" class="f-pill" [class.on]="sportFilter() === f" (click)="setFilter(f)">
              {{ f === 'ALL' ? 'All Sports (03)' : f === 'SOCCER' ? '⚽ Soccer' : f === 'BASEBALL' ? '⚾ Baseball' : '🏀 Basketball' }}
            </button>
          }
        </div>

        <div class="sports-grid">
          <div class="matches-col">
            @for (m of filteredMatches(); track m.id) {
              <article class="match-card" [class.settled]="m.status === 'FINAL'" [class.locked]="m.status === 'SUSPENDED'">
                <div class="match-meta">
                  <span>{{ m.icon }} {{ m.league }} &middot; 📍 {{ m.venue }}</span>
                  <span class="clock-pill" [class.live]="m.status === 'LIVE'" [class.warn]="m.status === 'SUSPENDED'">
                    @if (m.status === 'LIVE') {
                      ● LIVE {{ formatClock(m.secondsElapsed) }} &middot; {{ m.periodLabel }}
                    } @else if (m.status === 'SUSPENDED') {
                      🔒 MARKET LOCKED BY ADMIN
                    } @else {
                      ✓ FINAL SCORE
                    }
                  </span>
                </div>

                <div class="scoreboard">
                  <div class="team-name">{{ m.teamA }}</div>
                  <div class="score-box">{{ m.scoreA }} &ndash; {{ m.scoreB }}</div>
                  <div class="team-name right">{{ m.teamB }}</div>
                </div>

                @if (m.status === 'LIVE') {
                  <div class="pitch-bar" aria-hidden="true">
                    <span class="ball-dot">{{ m.icon }}</span>
                  </div>
                }

                <div class="odds-row">
                  <button
                    type="button"
                    class="odds-btn"
                    [class.picked]="isPicked(m.id, 'A')"
                    [disabled]="m.status !== 'LIVE'"
                    (click)="selectOdds(m.id, 'A')"
                  >
                    <span>{{ m.teamA }}</span>
                    <b>{{ m.oddsA.toFixed(2) }}x</b>
                  </button>

                  @if (m.oddsDraw !== null) {
                    <button
                      type="button"
                      class="odds-btn"
                      [class.picked]="isPicked(m.id, 'DRAW')"
                      [disabled]="m.status !== 'LIVE'"
                      (click)="selectOdds(m.id, 'DRAW')"
                    >
                      <span>Draw</span>
                      <b>{{ m.oddsDraw.toFixed(2) }}x</b>
                    </button>
                  }

                  <button
                    type="button"
                    class="odds-btn"
                    [class.picked]="isPicked(m.id, 'B')"
                    [disabled]="m.status !== 'LIVE'"
                    (click)="selectOdds(m.id, 'B')"
                  >
                    <span>{{ m.teamB }}</span>
                    <b>{{ m.oddsB.toFixed(2) }}x</b>
                  </button>
                </div>

                <div class="match-actions">
                  @if (m.status === 'LIVE') {
                    <button type="button" class="mini-btn" (click)="simulatePlayEvent(m.id)">
                      ⚡ Simulate Goal / Score
                    </button>
                    <button type="button" class="mini-btn primary" (click)="finishMatch(m.id)">
                      End Match &amp; Settle Bets &rarr;
                    </button>
                  } @else if (m.status === 'FINAL') {
                    <button type="button" class="mini-btn" (click)="rematch(m.id)">
                      ↻ Start New Match
                    </button>
                  }
                </div>
              </article>
            }
          </div>

          <aside class="slip-col">
            <div class="slip-card">
              <span class="lbl">BET SLIP (VIRTUAL COINS)</span>
              @if (selectedBetTarget(); as target) {
                <div class="slip-target">
                  <strong>{{ target.match.icon }} {{ target.pickLabel }}</strong>
                  <span class="muted">{{ target.match.teamA }} vs {{ target.match.teamB }} &middot; @ {{ target.odds.toFixed(2) }}x</span>
                </div>
              } @else {
                <p class="muted">Click any team odds on the left to load your Bet Slip.</p>
              }

              <label class="fld">
                <span>Coin Stake (Min 10 &middot; Available {{ coins() }})</span>
                <input
                  type="number"
                  min="1"
                  [value]="stakeInput()"
                  (input)="onStakeChange($event)"
                />
              </label>

              <div class="quick-stakes">
                @for (amt of [50, 100, 250, 500]; track amt) {
                  <button type="button" class="f-pill" (click)="stakeInput.set(amt); betError.set('')">
                    {{ amt }}
                  </button>
                }
              </div>

              <div class="payout-row">
                <span>Potential Coin Win</span>
                <b>{{ potentialWin() }} 🪙</b>
              </div>

              @if (betError()) {
                <p class="err-box" role="alert">{{ betError() }}</p>
              }
              @if (betSuccess()) {
                <p class="ok-box" role="status">{{ betSuccess() }}</p>
              }

              <button type="button" class="place-btn" (click)="placeBet()">
                Place Coin Bet &rarr;
              </button>
            </div>

            <div class="slip-card">
              <span class="lbl">LIVE &amp; SETTLED TICKETS ({{ bets().length }})</span>
              @if (bets().length === 0) {
                <p class="muted">No bets placed yet. Pick a team &amp; bet coins above.</p>
              } @else {
                @for (b of bets(); track b.id) {
                  <div class="ticket-row">
                    <div>
                      <strong>{{ b.pickText }}</strong>
                      <div class="muted">{{ b.stake }} 🪙 @ {{ b.odds.toFixed(2) }}x &rarr; {{ b.potential }} 🪙</div>
                    </div>
                    <span class="b-status" [class.won]="b.status === 'WON'" [class.lost]="b.status === 'LOST'">
                      {{ b.status }}
                    </span>
                  </div>
                }
              }
            </div>
          </aside>
        </div>
      } @else {
        <div class="admin-grid">
          @for (m of matches(); track m.id) {
            <div class="slip-card">
              <div class="match-meta">
                <strong>{{ m.icon }} {{ m.teamA }} vs {{ m.teamB }}</strong>
                <span class="clock-pill">{{ m.status }}</span>
              </div>
              <p class="muted">Venue: {{ m.venue }} &middot; Odds A: {{ m.oddsA.toFixed(2) }}x / B: {{ m.oddsB.toFixed(2) }}x</p>
              <div class="match-actions">
                <button type="button" class="mini-btn" (click)="nudgeOdds(m.id, 'A', 0.15)">Team A +0.15x</button>
                <button type="button" class="mini-btn" (click)="nudgeOdds(m.id, 'A', -0.15)">Team A -0.15x</button>
                <button type="button" class="mini-btn primary" (click)="toggleLockMatch(m.id)">
                  {{ m.status === 'SUSPENDED' ? '🔓 Unlock Market' : '🔒 Suspend Market' }}
                </button>
              </div>
            </div>
          }
          @if (adminMsg()) {
            <p class="err-box">{{ adminMsg() }}</p>
          }
        </div>
      }
    </div>
  `,
  styles: [
    `
      .sports-shell, .matches-col, .slip-col, .admin-grid { display: flex; flex-direction: column; gap: 14px; }
      .top-bar, .match-meta, .payout-row, .ticket-row { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; }
      .tabs, .wallet-bar, .sport-filters, .quick-stakes, .match-actions { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
      .tab, .f-pill, .mini-btn, .btn-outline, .match-meta, .lbl, .err-box, .ok-box, .b-status { font-family: var(--mono); font-size: 11px; }
      .tab, .f-pill, .mini-btn, .btn-outline { height: 34px; padding: 0 12px; border: 1px solid var(--rule-strong); border-radius: 6px; background: var(--bg-alt); color: var(--fg); }
      .tab.on, .f-pill.on, .mini-btn.primary { background: var(--fg); color: var(--bg); border-color: var(--fg); }
      .wallet-pill { font-family: var(--mono); font-size: 12.5px; padding: 6px 12px; border: 1px solid var(--accent); border-radius: 6px; background: var(--bg-alt); }
      .sports-grid { display: grid; grid-template-columns: 1fr; gap: 18px; align-items: start; }
      @media (min-width: 900px) { .sports-grid { grid-template-columns: 1.55fr 1fr; } }
      .match-card, .slip-card { padding: 16px; background: var(--bg-alt); border: 1px solid var(--rule); border-radius: 10px; box-shadow: 0 4px 16px rgba(0,0,0,.03); display: flex; flex-direction: column; gap: 12px; animation: popIn .3s var(--ease); }
      .win-burst { font-family: var(--mono); font-size: 12px; padding: 5px 10px; border-radius: 99px; background: var(--accent); color: #fff; animation: coinPop .45s var(--ease); }
      .pitch-bar { position: relative; height: 22px; border-radius: 99px; background: color-mix(in srgb, var(--accent) 12%, var(--bg)); border: 1px dashed var(--rule-strong); overflow: hidden; display: flex; align-items: center; }
      .ball-dot { position: absolute; font-size: 14px; animation: playBall 3.4s ease-in-out infinite; }
      @keyframes playBall { 0%, 100% { left: 8%; transform: rotate(0deg); } 50% { left: 86%; transform: rotate(360deg); } }
      .match-card.locked { opacity: .78; border-color: #b45309; }
      .match-meta, .muted { color: var(--fg-soft); }
      .clock-pill { padding: 3px 8px; border-radius: 99px; border: 1px solid var(--rule-strong); background: var(--bg); }
      .clock-pill.live, .b-status.won { border-color: var(--accent); color: var(--accent); }
      .clock-pill.warn, .b-status.lost { border-color: #b45309; color: #b45309; }
      .scoreboard { display: grid; grid-template-columns: 1fr auto 1fr; gap: 12px; align-items: center; }
      .team-name { font-size: 16px; font-weight: 500; }
      .team-name.right { text-align: right; }
      .score-box { font-family: var(--mono); font-size: 20px; font-weight: 500; padding: 6px 14px; border: 1px solid var(--rule-strong); border-radius: 6px; background: var(--bg); font-variant-numeric: tabular-nums; }
      .odds-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 8px; }
      .odds-btn { padding: 10px 12px; border: 1px solid var(--rule-strong); border-radius: 8px; background: var(--bg); display: flex; justify-content: space-between; align-items: center; font-size: 12.5px; transition: transform .15s ease, border-color .2s ease; }
      .odds-btn:hover:not(:disabled) { transform: translateY(-2px); border-color: var(--accent); }
      .odds-btn.picked { border-color: var(--accent); background: var(--accent); color: #fff; }
      .odds-btn:disabled { opacity: .45; cursor: not-allowed; }
      .lbl { letter-spacing: .06em; color: var(--accent); }
      .slip-target, .fld input { border: 1px solid var(--rule-strong); border-radius: 6px; background: var(--bg); }
      .slip-target { padding: 10px; display: flex; flex-direction: column; gap: 3px; }
      .muted { font-size: 12px; }
      .fld { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--fg-soft); }
      .fld input { height: 38px; padding: 0 10px; color: var(--fg); font-family: var(--mono); font-size: 13px; }
      .place-btn { height: 42px; border-radius: 8px; background: var(--fg); color: var(--bg); font-size: 13.5px; font-weight: 500; }
      .place-btn:hover { background: var(--accent); color: #fff; }
      .err-box, .ok-box { padding: 8px 10px; border-radius: 6px; background: var(--bg); border: 1px solid; }
      .err-box { border-color: #b91c1c; color: #b91c1c; animation: shakeX .3s ease; }
      .ok-box { border-color: var(--accent); color: var(--accent); animation: coinPop .35s var(--ease); }
      .ticket-row { padding: 8px 0; border-bottom: 1px dashed var(--rule); font-size: 12.5px; }
      .b-status { padding: 2px 7px; border: 1px solid var(--rule-strong); border-radius: 4px; }
    `,
  ],
})
export class AppSportsComponent implements OnInit, OnDestroy {
  protected readonly viewMode = signal<'play' | 'admin'>('play');
  protected readonly sportFilter = signal<SportKind>('ALL');
  protected readonly coins = signal(1000);
  protected readonly stakeInput = signal(100);
  protected readonly betError = signal('');
  protected readonly betSuccess = signal('');
  protected readonly adminMsg = signal('');
  protected readonly lastPayout = signal(0);

  protected readonly matches = signal<MatchFixture[]>([
    {
      id: 'm1',
      sport: 'SOCCER',
      icon: '⚽',
      league: 'Premier Cup',
      venue: 'North Arena · Pitch 1',
      periodLabel: '2nd Half',
      secondsElapsed: 3812,
      teamA: 'Blue Strikers',
      teamB: 'Red United',
      scoreA: 2,
      scoreB: 1,
      oddsA: 1.85,
      oddsDraw: 3.1,
      oddsB: 2.35,
      status: 'LIVE',
    },
    {
      id: 'm2',
      sport: 'BASEBALL',
      icon: '⚾',
      league: 'Diamond Series',
      venue: 'Harbor Park · Field A',
      periodLabel: '6th Inning',
      secondsElapsed: 2440,
      teamA: 'City Sluggers',
      teamB: 'Metro Sox',
      scoreA: 4,
      scoreB: 4,
      oddsA: 2.05,
      oddsDraw: null,
      oddsB: 2.15,
      status: 'LIVE',
    },
    {
      id: 'm3',
      sport: 'BASKETBALL',
      icon: '🏀',
      league: 'Metro Hoops',
      venue: 'Skyline Dome · Court 1',
      periodLabel: 'Q3',
      secondsElapsed: 1925,
      teamA: 'Hoops Kings',
      teamB: 'Sky Hawks',
      scoreA: 68,
      scoreB: 64,
      oddsA: 1.75,
      oddsDraw: null,
      oddsB: 2.4,
      status: 'LIVE',
    },
  ]);

  protected readonly selection = signal<{ matchId: string; side: PickSide } | null>({
    matchId: 'm1',
    side: 'A',
  });
  protected readonly bets = signal<PlacedBet[]>([]);

  protected readonly filteredMatches = computed(() => {
    const f = this.sportFilter();
    return f === 'ALL' ? this.matches() : this.matches().filter((m) => m.sport === f);
  });

  protected readonly selectedBetTarget = computed(() => {
    const sel = this.selection();
    if (!sel) return null;
    const match = this.matches().find((m) => m.id === sel.matchId);
    if (!match) return null;
    const odds =
      sel.side === 'A'
        ? match.oddsA
        : sel.side === 'B'
          ? match.oddsB
          : (match.oddsDraw ?? 3.0);
    const pickLabel =
      sel.side === 'A' ? match.teamA : sel.side === 'B' ? match.teamB : 'Draw';
    return { match, side: sel.side, odds, pickLabel };
  });

  protected readonly potentialWin = computed(() => {
    const t = this.selectedBetTarget();
    const s = Number(this.stakeInput()) || 0;
    return t && s > 0 ? Math.round(s * t.odds) : 0;
  });

  private timer: ReturnType<typeof setInterval> | null = null;

  ngOnInit(): void {
    this.timer = setInterval(() => {
      this.matches.update((list) =>
        list.map((m) => (m.status === 'LIVE' ? { ...m, secondsElapsed: m.secondsElapsed + 1 } : m)),
      );
    }, 1000);
  }

  ngOnDestroy(): void {
    if (this.timer !== null) clearInterval(this.timer);
  }

  protected formatClock(sec: number): string {
    const mm = Math.floor(sec / 60);
    const ss = sec % 60;
    return `${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
  }

  protected setFilter(f: string): void {
    this.sportFilter.set(f as SportKind);
  }

  protected isPicked(matchId: string, side: PickSide): boolean {
    const sel = this.selection();
    return sel?.matchId === matchId && sel.side === side;
  }

  protected selectOdds(matchId: string, side: PickSide): void {
    this.selection.set({ matchId, side });
    this.betError.set('');
    this.betSuccess.set('');
  }

  protected onStakeChange(e: Event): void {
    this.stakeInput.set(Number((e.target as HTMLInputElement).value));
    this.betError.set('');
  }

  protected addFreeCoins(): void {
    this.coins.update((c) => c + 500);
    this.betError.set('');
  }

  protected placeBet(): void {
    this.betError.set('');
    this.betSuccess.set('');
    const target = this.selectedBetTarget();
    if (!target) {
      this.betError.set('Select a team or draw odds from a live match first.');
      return;
    }
    if (target.match.status !== 'LIVE') {
      this.betError.set(
        target.match.status === 'SUSPENDED'
          ? 'Market is suspended by Admin — cannot place bet.'
          : 'This match is already finished.',
      );
      return;
    }
    const stake = this.stakeInput();
    if (!Number.isFinite(stake) || !Number.isInteger(stake) || stake < 10) {
      this.betError.set('Minimum valid stake is 10 whole coins.');
      return;
    }
    if (stake > this.coins()) {
      this.betError.set(`Insufficient coins (${this.coins()} available). Click +500 Free Coins or lower stake.`);
      return;
    }

    const potential = Math.round(stake * target.odds);
    this.coins.update((c) => c - stake);
    this.bets.update((list) => [
      {
        id: `B-${Date.now()}-${list.length}`,
        matchId: target.match.id,
        pickSide: target.side,
        label: `${target.match.teamA} vs ${target.match.teamB}`,
        pickText: `${target.match.icon} ${target.pickLabel}`,
        odds: target.odds,
        stake,
        potential,
        status: 'ACTIVE',
      },
      ...list,
    ]);
    this.betSuccess.set(`Bet placed: ${stake} 🪙 on ${target.pickLabel}! Finish match to settle.`);
  }

  protected simulatePlayEvent(matchId: string): void {
    this.matches.update((list) =>
      list.map((m) => {
        if (m.id !== matchId || m.status !== 'LIVE') return m;
        const inc = m.sport === 'BASKETBALL' ? 2 : 1;
        const sideA = Math.random() > 0.48;
        return {
          ...m,
          scoreA: sideA ? m.scoreA + inc : m.scoreA,
          scoreB: sideA ? m.scoreB : m.scoreB + inc,
        };
      }),
    );
  }

  protected finishMatch(matchId: string): void {
    const match = this.matches().find((m) => m.id === matchId);
    if (!match || match.status !== 'LIVE') return;

    // Guarantee a decisive winner for Baseball/Basketball
    let sA = match.scoreA;
    let sB = match.scoreB;
    if (match.sport !== 'SOCCER' && sA === sB) sA += 1;

    const winnerSide: PickSide = sA > sB ? 'A' : sB > sA ? 'B' : 'DRAW';
    const winnerLabel =
      winnerSide === 'A' ? match.teamA : winnerSide === 'B' ? match.teamB : 'Draw';

    this.matches.update((list) =>
      list.map((m) => (m.id === matchId ? { ...m, scoreA: sA, scoreB: sB, status: 'FINAL' } : m)),
    );

    let totalWon = 0;
    this.bets.update((list) =>
      list.map((b) => {
        if (b.matchId !== matchId || b.status !== 'ACTIVE') return b;
        const won = b.pickSide === winnerSide;
        if (won) totalWon += b.potential;
        return { ...b, status: won ? 'WON' : 'LOST' };
      }),
    );
    if (totalWon > 0) {
      this.coins.update((c) => c + totalWon);
      this.lastPayout.set(totalWon);
      setTimeout(() => this.lastPayout.set(0), 3200);
    }
    this.betSuccess.set(
      totalWon > 0
        ? `Match ended (${sA}–${sB}) · Winner: ${winnerLabel} · Paid +${totalWon} 🪙!`
        : `Match ended (${sA}–${sB}) · Winner: ${winnerLabel}.`,
    );
  }

  protected rematch(matchId: string): void {
    this.matches.update((list) =>
      list.map((m) =>
        m.id === matchId ? { ...m, scoreA: 0, scoreB: 0, secondsElapsed: 60, status: 'LIVE' } : m,
      ),
    );
  }

  protected toggleLockMatch(matchId: string): void {
    this.adminMsg.set('');
    this.matches.update((list) =>
      list.map((m) => {
        if (m.id !== matchId || m.status === 'FINAL') return m;
        return { ...m, status: m.status === 'SUSPENDED' ? 'LIVE' : 'SUSPENDED' };
      }),
    );
  }

  protected nudgeOdds(matchId: string, side: 'A' | 'B', delta: number): void {
    this.adminMsg.set('');
    const target = this.matches().find((m) => m.id === matchId);
    if (!target) return;
    const next = Number(((side === 'A' ? target.oddsA : target.oddsB) + delta).toFixed(2));
    if (next < 1.1 || next > 10) {
      this.adminMsg.set('Validation: Odds must stay between 1.10x and 10.00x.');
      return;
    }
    this.matches.update((list) =>
      list.map((m) =>
        m.id === matchId
          ? { ...m, oddsA: side === 'A' ? next : m.oddsA, oddsB: side === 'B' ? next : m.oddsB }
          : m,
      ),
    );
  }
}
