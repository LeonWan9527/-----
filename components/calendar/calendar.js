Component({
  properties: {
    year: Number,
    month: Number,
    marks: {
      type: Object,
      value: {}
    }
  },

  data: {
    weekdays: ['一', '二', '三', '四', '五', '六', '日'],
    days: [],
    _lastBuildKey: ''
  },

  observers: {
    'year, month, marks': function() {
      this.buildCalendar()
    }
  },

  methods: {
    buildCalendar() {
      const { year, month, marks } = this.data
      if (!year || !month) return

      const buildKey = `${year}-${month}-${Object.keys(marks || {}).length}`
      if (buildKey === this.data._lastBuildKey) return
      this.data._lastBuildKey = buildKey

      const firstDay = new Date(year, month - 1, 1)
      const startWeekday = (firstDay.getDay() + 6) % 7
      const totalDays = new Date(year, month, 0).getDate()
      const days = []

      for (let i = 0; i < startWeekday; i++) {
        days.push({ id: 'blank-' + i, empty: true })
      }

      for (let day = 1; day <= totalDays; day++) {
        const date = year + '-' + String(month).padStart(2, '0') + '-' + String(day).padStart(2, '0')
        const mark = marks[date] || {}
        const flowLevel = typeof mark.flowLevel === 'number' ? mark.flowLevel : -1
        const bars = []
        if (mark.type === 'period-recorded') {
          var barCount = (flowLevel >= 0 ? flowLevel : 2) + 1
          for (var b = 0; b < barCount; b++) { bars.push(b) }
        }
        days.push({
          id: date,
          day: day,
          date: date,
          empty: false,
          type: mark.type || '',
          today: !!mark.today,
          flowLevel: flowLevel,
          flowBars: bars
        })
      }

      this.setData({ days: days })
    },

    onDayTap(e) {
      var date = e.currentTarget.dataset.date
      var empty = e.currentTarget.dataset.empty
      if (empty) return
      this.triggerEvent('dayclick', { date: date })
    },

    prevMonth() {
      this.triggerMonthChange(-1)
    },

    nextMonth() {
      this.triggerMonthChange(1)
    },

    triggerMonthChange(offset) {
      var date = new Date(this.data.year, this.data.month - 1 + offset, 1)
      this.triggerEvent('monthchange', {
        year: date.getFullYear(),
        month: date.getMonth() + 1
      })
    }
  }
})
