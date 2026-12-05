package app.tandem.data

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.LocalDate
import java.time.LocalDateTime

class GameRulesTest {
    @Test fun glowGridPatternsAlwaysFitAndCanBeAnswered() {
        for (seed in 0L until 200L) for (round in 0 until 60) {
            val cells = GlowGrid.side(round) * GlowGrid.side(round)
            val p = GlowGrid.pattern(seed, round, 0)
            assertEquals(GlowGrid.count(round), p.size)
            assertTrue(p.all { it in 0 until cells })
            assertTrue("more dark squares than lit ones", p.size * 2 < cells)
            if (round <= 12) {
                assertTrue(GlowGrid.showMs(round) >= 700)
                assertTrue("enough time to tap every light", GlowGrid.answerMs(round) >= p.size * 900L)
            }
        }
        assertEquals(GlowGrid.pattern(5, 2, 0), GlowGrid.pattern(5, 2, 0))
        assertTrue("and it does run out in the end", GlowGrid.answerMs(40) <= 2000 && GlowGrid.showMs(40) <= 400)
    }

    @Test fun twoGatesNeverShowTheSameLightTwiceAndKeepAWindowToAnswer() {
        for (seed in 0L until 200L) for (i in 0 until 400) {
            val (l, r) = TwoGates.gates(seed, i)
            assertTrue(l != r && l in 0 until TwoGates.KINDS && r in 0 until TwoGates.KINDS)
            if (i % TwoGates.SHIFT != 0) assertFalse(TwoGates.shifted(seed, i))
        }
        assertTrue(TwoGates.limitMs(0) >= 1500)
        assertTrue("fair for a long while", TwoGates.limitMs(60) >= 450)
        assertTrue("and it does run out in the end", TwoGates.limitMs(220) <= 150)
    }

    @Test fun candlesStartLitOnlyGetFasterAndPayMoreWhenLow() {
        for (seed in 0L until 200L) {
            val s = Candles.start(seed)
            assertEquals(Candles.COUNT, s.size)
            assertTrue(s.all { it > .5f && it <= 1f })
            for (k in 0 until Candles.COUNT) assertTrue(Candles.burnPerSecond(seed, k, 60_000) > Candles.burnPerSecond(seed, k, 0))
            assertTrue("a first candle lasts a while", s.indices.all { s[it] / Candles.burnPerSecond(seed, it, 0) > 4f })
        }
        assertEquals(0, Candles.points(.9f))
        assertTrue(Candles.points(.05f) > Candles.points(.5f) && Candles.points(.5f) > 0)
    }

    @Test fun yaldaRunsFromTheEveningBeforeUntilNineTheMorningAfter() {
        val day = LocalDate.of(2026, 12, 21)
        fun at(d: Int, h: Int, m: Int = 0) = Yalda.inWindow(LocalDateTime.of(2026, 12, d, h, m), day)
        assertFalse(at(20, 17, 59))
        assertTrue(at(20, 18))
        assertTrue(at(21, 3))
        assertTrue(at(21, 23, 59))
        assertTrue(at(22, 8, 59))
        assertFalse(at(22, 9))
        assertFalse(at(23, 1))
    }
}
