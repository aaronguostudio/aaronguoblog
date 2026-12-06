<script setup lang="ts">
import {
  bitOffset, decrypt, encrypt, latticeModulus as q, latticeSecret, makeRows, solveTwoRows,
  type Bit,
} from '~/utils/latticeLock'

const props = withDefaults(defineProps<{ lang?: 'zh' | 'en' }>(), { lang: 'zh' })
const labels = {
  zh: {
    title: '格上的一把锁', public: '公钥', choose: '勾选要相加的行。',
    row: '行', hidden: '显示隐藏信息', secret: '秘密', error: '误差',
    lock: '上锁', bit: '要锁住的比特', ciphertext: '密文', open: '开锁',
    decode: '解出的比特', match: '与原比特一致', fail: '解错了',
    dial: '模 97 的解码圆盘', rule: '圆盘从 0 到 96。落在 25 到 72 之间（含两端）解为 1，其余解为 0。',
    noise: '噪声', scale: '噪声倍数', sum: '所选行的误差之和',
    attacker: '查看攻击者的结果', solve: '忽略误差，把第 1、2 行当作精确方程求解。',
    guess: '推算出的秘密', opening: '用它开锁', dependent: '两行在模 97 下线性相关，无法确定唯一的秘密。',
    lesson: '没有噪声，两行方程就能解出秘密；有了噪声，解出来的是错的',
    toy: '这个玩具只有 5 行，外人把 31 种挑法挨个试一遍，也能猜出挑了哪几行。真实方案有几百个位置，混合时用随机的小系数，上锁时还会再加新的噪声，这条路走不通。',
  },
  en: {
    title: 'Lattice lock', public: 'Public key', choose: 'Choose the rows to add.',
    row: 'Row', hidden: 'Show what’s hidden', secret: 'Secret', error: 'Error',
    lock: 'Lock', bit: 'Bit to lock', ciphertext: 'Ciphertext', open: 'Open',
    decode: 'Decoded bit', match: 'Matches the original', fail: 'Decryption failed',
    dial: 'Decoding dial modulo 97', rule: 'The dial runs from 0 to 96. Values 25 through 72 decode to 1. All others decode to 0.',
    noise: 'Noise', scale: 'Noise multiplier', sum: 'Sum of selected errors',
    attacker: 'Show attacker view', solve: 'Ignore the errors and solve rows 1 and 2 as exact equations.',
    guess: 'Guessed secret', opening: 'Opening with this guess', dependent: 'The rows are dependent modulo 97, so there is no unique secret.',
    lesson: 'Without noise, two equations reveal the secret. With noise, the answer is wrong.',
    toy: 'This toy has only 5 rows, so an outsider could try all 31 ways of picking them and find which ones were added. The real scheme has hundreds of positions, mixes them with small random coefficients and adds fresh noise when locking, so that shortcut does not work.',
  },
}
const t = computed(() => labels[props.lang])
const selected = ref([0, 2, 4])
const bit = ref<Bit>(0)
const bits = [0, 1] as const
const radioName = useId()
const k = ref(1)
const reveal = ref(false)
const attacker = ref(false)

const rows = computed(() => makeRows(k.value))
const chosen = computed(() => rows.value.filter((_, index) => selected.value.includes(index)))
const errorSum = computed(() => chosen.value.reduce((sum, row) => sum + row.error, 0))
const cipher = computed(() => encrypt(chosen.value, bit.value))
const opened = computed(() => decrypt(cipher.value, latticeSecret))
const guessedSecret = computed(() => solveTwoRows(rows.value[0]!, rows.value[1]!))
const guessedResult = computed(() => guessedSecret.value && decrypt(cipher.value, guessedSecret.value))

function terms(column: 'a1' | 'a2' | 'b') {
  return chosen.value.map(row => row[column]).join(' + ') || '0'
}

// Put residue zero at twelve o’clock and advance clockwise.
const angle = computed(() => 2 * Math.PI * opened.value.d / q)
</script>

<template>
  <section :lang="lang" :aria-label="t.title" class="not-prose my-8 min-w-0 rounded-xl border border-border bg-card text-card-foreground">
    <header class="rounded-t-xl bg-muted px-4 py-3 sm:px-6">
      <h2 class="text-xl font-semibold">{{ t.title }}</h2>
    </header>
    <div class="divide-y divide-border px-4 sm:px-6">
      <section class="space-y-3 py-4">
        <h3 class="font-semibold">{{ t.public }}</h3>
        <p class="text-sm text-muted-foreground">{{ t.choose }}</p>
        <table :aria-label="t.public" class="w-full table-fixed text-center text-sm tabular-nums">
          <thead class="text-muted-foreground">
            <tr>
              <th scope="col">{{ t.row }}</th>
              <th scope="col">a₁</th>
              <th scope="col">a₂</th>
              <th scope="col" class="border-l border-border">b</th>
              <th v-if="reveal" scope="col">{{ t.error }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, index) in rows" :key="index" class="border-t border-border">
              <th scope="row" class="font-normal">
                <label class="inline-flex cursor-pointer items-center gap-1 py-2">
                  <input v-model="selected" type="checkbox" :value="index" :aria-label="t.row + ' ' + (index + 1)">
                  {{ index + 1 }}
                </label>
              </th>
              <td>{{ row.a1 }}</td>
              <td>{{ row.a2 }}</td>
              <td class="border-l border-border font-semibold">{{ row.b }}</td>
              <td v-if="reveal">{{ row.error }}</td>
            </tr>
          </tbody>
        </table>
        <label class="flex cursor-pointer items-center gap-2 text-sm">
          <input v-model="reveal" type="checkbox">
          {{ t.hidden }}
        </label>
        <p v-if="reveal" class="text-sm">{{ t.secret }} s = ({{ latticeSecret.join(', ') }})</p>
      </section>

      <section class="space-y-3 py-4">
        <h3 class="font-semibold">{{ t.lock }}</h3>
        <fieldset class="flex gap-4 text-sm">
          <legend class="mb-1 text-muted-foreground">{{ t.bit }}</legend>
          <label v-for="option in bits" :key="option" class="inline-flex cursor-pointer items-center gap-2 py-1">
            <input v-model="bit" type="radio" :name="radioName" :value="option">
            {{ option }}
          </label>
        </fieldset>
        <div class="space-y-1 rounded-lg bg-muted p-3 font-mono text-sm">
          <p>u₁ = ({{ terms('a1') }}) mod {{ q }} = {{ cipher.u[0] }}</p>
          <p>u₂ = ({{ terms('a2') }}) mod {{ q }} = {{ cipher.u[1] }}</p>
          <p>v = ({{ terms('b') }} + {{ bit }}·{{ bitOffset }}) mod {{ q }} = {{ cipher.v }}</p>
        </div>
        <p class="font-medium">{{ t.ciphertext }} (u₁, u₂, v) = ({{ cipher.u.join(', ') }}, {{ cipher.v }})</p>
      </section>

      <section class="space-y-3 py-4">
        <h3 class="font-semibold">{{ t.open }}</h3>
        <p class="font-mono text-sm">d = ({{ cipher.v }} − ({{ latticeSecret[0] }}·{{ cipher.u[0] }} + {{ latticeSecret[1] }}·{{ cipher.u[1] }})) mod {{ q }} = {{ opened.d }}</p>
        <div class="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-5">
          <svg viewBox="0 0 128 128" role="img" :aria-label="t.dial + ', d = ' + opened.d" class="h-32 w-32 shrink-0">
            <circle cx="64" cy="64" r="49" fill="none" stroke-width="14" class="stroke-border" />
            <!-- The lower arc covers residues 25 through 72 inclusive. -->
            <circle
              cx="64" cy="64" r="49" pathLength="97" stroke-dasharray="48 49" stroke-dashoffset="-24.5"
              transform="rotate(-90 64 64)" fill="none" stroke-width="14" class="stroke-muted-foreground"
            />
            <g text-anchor="middle" class="fill-current text-xs">
              <text x="64" y="36">0</text>
              <text x="64" y="99">1</text>
              <text x="64" y="68" class="font-semibold">d = {{ opened.d }}</text>
            </g>
            <circle
              :cx="64 + 49 * Math.sin(angle)" :cy="64 - 49 * Math.cos(angle)" r="6"
              stroke-width="2" class="fill-primary stroke-card"
            />
          </svg>
          <div class="space-y-2">
            <p class="text-sm text-muted-foreground">{{ t.rule }}</p>
            <p role="status" class="font-semibold" :class="{ 'text-destructive': opened.bit !== bit }">
              {{ t.decode }} = {{ opened.bit }} · {{ opened.bit === bit ? t.match : t.fail }}
            </p>
          </div>
        </div>
      </section>

      <section class="space-y-3 py-4">
        <h3 class="font-semibold">{{ t.noise }}</h3>
        <label class="block text-sm">
          {{ t.scale }} k = {{ k }}
          <input v-model.number="k" type="range" min="1" max="30" step="1" class="mt-2 block w-full accent-primary">
        </label>
        <p class="text-sm">{{ t.sum }} = {{ errorSum }}</p>
        <label class="flex cursor-pointer items-center gap-2 text-sm">
          <input v-model="attacker" type="checkbox">
          {{ t.attacker }}
        </label>
        <div v-if="attacker" class="space-y-2 rounded-lg bg-muted p-3 text-sm">
          <p>{{ t.solve }}</p>
          <template v-if="guessedSecret && guessedResult">
            <p>{{ t.guess }} s′ = ({{ guessedSecret.join(', ') }})</p>
            <p>{{ t.opening }} d′ = {{ guessedResult.d }} · {{ t.decode }} = {{ guessedResult.bit }}</p>
          </template>
          <p v-else>{{ t.dependent }}</p>
          <p class="text-muted-foreground">{{ t.lesson }}</p>
          <p class="text-muted-foreground">{{ t.toy }}</p>
        </div>
      </section>
    </div>
  </section>
</template>
