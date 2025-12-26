import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { supabase, Lesson, Goal } from '@/lib/supabase';
import StackedBarChart, { ChartDataPoint } from '@/components/StackedBarChart';

type TimeFrame = 'week' | 'month' | 'year';

export default function StatisticsScreen() {
  const [timeFrame, setTimeFrame] = useState<TimeFrame>('month');
  const [chartData, setChartData] = useState<ChartDataPoint[]>([]);
  const [totalHours, setTotalHours] = useState(0);
  const [monthlyGoal, setMonthlyGoal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStatistics();
  }, [timeFrame]);

  const getTimeFrameDates = () => {
    const now = new Date();
    const startDate = new Date();

    switch (timeFrame) {
      case 'week':
        startDate.setDate(now.getDate() - 7);
        break;
      case 'month':
        startDate.setMonth(now.getMonth());
        startDate.setDate(1);
        startDate.setHours(0, 0, 0, 0);
        break;
      case 'year':
        startDate.setFullYear(now.getFullYear());
        startDate.setMonth(0);
        startDate.setDate(1);
        startDate.setHours(0, 0, 0, 0);
        break;
    }

    return startDate.toISOString();
  };

  const fetchStatistics = async () => {
    setLoading(true);
    try {
      const { data: goalData } = await supabase
        .from('goals')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (goalData) {
        setMonthlyGoal(goalData.yearly_hours_goal / 12);
      }

      let query = supabase
        .from('lessons')
        .select('*')
        .not('end_time', 'is', null);

      const startDate = getTimeFrameDates();
      query = query.gte('start_time', startDate);

      const { data, error } = await query;

      if (error) throw error;

      const groupedData: { [key: string]: {
        Teacher: number;
        'Acoustic drums': number;
        'Training pad': number;
        'Electronic drums': number;
      }} = {};

      let total = 0;

      data?.forEach((lesson: Lesson) => {
        if (lesson.end_time) {
          const start = new Date(lesson.start_time);
          const end = new Date(lesson.end_time);
          const hours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);

          let key: string;
          if (timeFrame === 'year') {
            key = start.toLocaleDateString('en-US', { month: 'short' });
          } else {
            key = start.toLocaleDateString('en-US', { month: 'numeric', day: 'numeric' });
          }

          if (!groupedData[key]) {
            groupedData[key] = {
              Teacher: 0,
              'Acoustic drums': 0,
              'Training pad': 0,
              'Electronic drums': 0,
            };
          }

          groupedData[key][lesson.lesson_type] += hours;
          total += hours;
        }
      });

      const chartDataArray: ChartDataPoint[] = Object.entries(groupedData).map(([label, values]) => ({
        label,
        ...values,
        total: values.Teacher + values['Acoustic drums'] + values['Training pad'] + values['Electronic drums'],
      }));

      if (timeFrame === 'year') {
        const monthsOrder = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        chartDataArray.sort((a, b) => monthsOrder.indexOf(a.label) - monthsOrder.indexOf(b.label));
      } else {
        chartDataArray.sort((a, b) => {
          const [aMonth, aDay] = a.label.split('/').map(Number);
          const [bMonth, bDay] = b.label.split('/').map(Number);
          if (aMonth !== bMonth) return aMonth - bMonth;
          return aDay - bDay;
        });
      }

      setChartData(chartDataArray);
      setTotalHours(total);
    } catch (error) {
      console.error('Error fetching statistics:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatHours = (hours: number) => {
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    return `${h}h ${m}m`;
  };

  const getTimeFrameLabel = () => {
    switch (timeFrame) {
      case 'week':
        return 'Last 7 Days';
      case 'month':
        return 'This Month';
      case 'year':
        return 'This Year';
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Practice Statistics</Text>

        <View style={styles.timeFrameSelector}>
          {(['week', 'month', 'year'] as TimeFrame[]).map((frame) => (
            <TouchableOpacity
              key={frame}
              style={[
                styles.timeFrameButton,
                timeFrame === frame && styles.timeFrameButtonActive,
              ]}
              onPress={() => setTimeFrame(frame)}>
              <Text
                style={[
                  styles.timeFrameButtonText,
                  timeFrame === frame && styles.timeFrameButtonTextActive,
                ]}>
                {frame.charAt(0).toUpperCase() + frame.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.totalCard}>
          <Text style={styles.totalLabel}>Total Practice Time</Text>
          <Text style={styles.totalValue}>{formatHours(totalHours)}</Text>
          <Text style={styles.totalPeriod}>{getTimeFrameLabel()}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {timeFrame === 'year' ? 'By Month' : 'By Day'}
          </Text>
          {loading ? (
            <Text style={styles.loadingText}>Loading...</Text>
          ) : chartData.length === 0 ? (
            <Text style={styles.emptyText}>No practice sessions recorded</Text>
          ) : (
            <StackedBarChart
              data={chartData}
              goalLine={timeFrame === 'year' ? monthlyGoal : undefined}
            />
          )}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F7',
  },
  content: {
    padding: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1D1D1F',
    marginBottom: 20,
  },
  timeFrameSelector: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 24,
  },
  timeFrameButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: '#FFF',
    borderWidth: 2,
    borderColor: '#E5E5EA',
  },
  timeFrameButtonActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  timeFrameButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1D1D1F',
    textAlign: 'center',
  },
  timeFrameButtonTextActive: {
    color: '#FFF',
  },
  totalCard: {
    backgroundColor: '#007AFF',
    borderRadius: 16,
    padding: 24,
    marginBottom: 30,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  totalLabel: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 8,
  },
  totalValue: {
    fontSize: 48,
    fontWeight: '700',
    color: '#FFF',
    marginBottom: 4,
  },
  totalPeriod: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1D1D1F',
    marginBottom: 16,
  },
  loadingText: {
    fontSize: 16,
    color: '#8E8E93',
    textAlign: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 16,
    color: '#8E8E93',
    textAlign: 'center',
    paddingVertical: 40,
  },
});
