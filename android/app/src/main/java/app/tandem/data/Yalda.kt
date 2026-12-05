package app.tandem.data

import java.time.LocalDate
import java.time.LocalDateTime

/**
 * The Yalda surprise (2.6.0). From the evening a day before Yalda night until 9 in the morning after it, the app
 * dresses up (see ui/components/YaldaSeason.kt). It is meant to be a surprise: keep it out of the patch notes
 * and release notes. Times are the phone's own clock.
 */
object Yalda {
    /** Yalda night begins on the evening of 30 Azar; the dress-up starts this hour on the day before. */
    const val STARTS_AT_HOUR = 18
    /** The morning after the longest night. */
    const val ENDS_AT_HOUR = 9

    fun inWindow(now: LocalDateTime, yaldaDay: LocalDate): Boolean =
        !now.isBefore(yaldaDay.minusDays(1).atTime(STARTS_AT_HOUR, 0)) && now.isBefore(yaldaDay.plusDays(1).atTime(ENDS_AT_HOUR, 0))

    fun active(now: LocalDateTime = LocalDateTime.now()): Boolean {
        // debug builds can preview it: --es occasion yalda
        if (Occasions.forced == "yalda") return true
        if (now.monthValue != 12) return false
        val day = Occasions.datesIn(now.year).firstOrNull { it.first.key == "yalda" }?.second ?: return false
        return inWindow(now, day)
    }
}
