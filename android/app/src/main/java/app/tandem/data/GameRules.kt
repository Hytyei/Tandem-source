package app.tandem.data

import kotlin.random.Random

/*
 * The rules behind the games added in 2.6.0, kept apart from their screens so they can be tested. Everything
 * comes from the round's seed, so both of you get the very same round.
 */

/** Glow Grid: some cells of a square grid light up; tap them all again. */
object GlowGrid {
    fun side(round: Int) = if (round < 3) 4 else 5
    fun count(round: Int) = if (round < 3) 3 + round else (round + 3).coerceAtMost(12)
    /** How long the cells stay lit. */
    fun showMs(round: Int): Long = ((1100L - round * 35).coerceAtLeast(650) + count(round) * 60L - late(round) * 60L).coerceAtLeast(300)
    /** How long you have to answer: running out costs a life, so a round can't stand still. */
    fun answerMs(round: Int): Long = (4000L + count(round) * 900L - late(round) * 600L).coerceAtLeast(1500)
    /** Rounds past the point where the lights stop multiplying: from there on the time shrinks instead. */
    private fun late(round: Int) = (round - 12).coerceAtLeast(0)
    /** [attempt] changes after a miss, so you can't just remember the answer you were shown. */
    fun pattern(seed: Long, round: Int, attempt: Int): Set<Int> {
        val cells = side(round) * side(round)
        return (0 until cells).shuffled(Random(seed * 41 + round * 1009L + attempt * 7L)).take(count(round)).toSet()
    }
}

/** Two Gates: a light arrives; send it through the gate that shows the same one. */
object TwoGates {
    const val KINDS = 4
    /** The gates get new lights after this many arrivals. */
    const val SHIFT = 8
    fun limitMs(i: Int): Long = ((1800L - i * 28).coerceAtLeast(480) - (i - 60).coerceAtLeast(0) * 3L).coerceAtLeast(120)
    /** The lights on the left and right gate for arrival [i]: always two different ones. */
    fun gates(seed: Long, i: Int): Pair<Int, Int> {
        val order = (0 until KINDS).shuffled(Random(seed * 31 + i / SHIFT))
        return order[0] to order[1]
    }
    fun goesLeft(seed: Long, i: Int): Boolean = Random(seed * 131 + i * 17L).nextInt(100) < 50
    /** True when the gates differ from the ones before [i]: the screen pauses to let you look. */
    fun shifted(seed: Long, i: Int): Boolean = i > 0 && gates(seed, i) != gates(seed, i - 1)
}

/** Candle Keeper: candles burn down; tend each one before it goes out. */
object Candles {
    const val COUNT = 6
    /** Only a candle that has burnt below this can be tended. */
    const val TEND_BELOW = .7f
    /** How much of each candle burns in a second, at [ms] into the round. It only ever gets quicker. */
    fun burnPerSecond(seed: Long, candle: Int, ms: Long): Float {
        val base = .062f + Random(seed * 53 + candle).nextFloat() * .05f
        return base * (1f + ms / 38_000f)
    }
    /** The flame heights a round starts with, staggered so they don't all ask at once. */
    fun start(seed: Long): List<Float> = (0 until COUNT).map { .55f + .45f * (it + 1) / COUNT }.shuffled(Random(seed * 59))
    /** Points for tending a candle at [level]: the closer it was to going out, the more. */
    fun points(level: Float): Int = if (level >= TEND_BELOW) 0 else 5 + ((TEND_BELOW - level) / TEND_BELOW * 15).toInt()
}
