import { View, Text, StyleSheet, ScrollView, Dimensions } from 'react-native';

const CHART_HEIGHT = 250;
const BAR_WIDTH = 30;
const BAR_SPACING = 20;

export interface ChartDataPoint {
  label: string;
  Teacher: number;
  'Acoustic drums': number;
  'Training pad': number;
  'Electronic drums': number;
  total: number;
}

interface StackedBarChartProps {
  data: ChartDataPoint[];
  goalLine?: number;
}

const COLORS = {
  Teacher: '#FF9500',
  'Acoustic drums': '#FF3B30',
  'Training pad': '#34C759',
  'Electronic drums': '#007AFF',
};

export default function StackedBarChart({ data, goalLine }: StackedBarChartProps) {
  const maxValue = Math.max(...data.map(d => d.total), goalLine || 0);
  const chartWidth = Math.max(
    Dimensions.get('window').width - 40,
    data.length * (BAR_WIDTH + BAR_SPACING) + 40
  );

  const getBarHeight = (value: number) => {
    if (maxValue === 0) return 0;
    return (value / maxValue) * CHART_HEIGHT;
  };

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={true}
        style={styles.scrollView}>
        <View style={[styles.chartContainer, { width: chartWidth }]}>
          {goalLine && goalLine > 0 && (
            <View
              style={[
                styles.goalLine,
                {
                  bottom: 30 + getBarHeight(goalLine),
                  width: chartWidth - 40,
                },
              ]}>
              <View style={styles.goalLineDash} />
              <Text style={styles.goalLineLabel}>Goal: {goalLine.toFixed(1)}h</Text>
            </View>
          )}

          <View style={styles.barsContainer}>
            {data.map((point, index) => {
              const segments: { type: string; value: number }[] = [];
              if (point['Electronic drums'] > 0) segments.push({ type: 'Electronic drums', value: point['Electronic drums'] });
              if (point['Training pad'] > 0) segments.push({ type: 'Training pad', value: point['Training pad'] });
              if (point['Acoustic drums'] > 0) segments.push({ type: 'Acoustic drums', value: point['Acoustic drums'] });
              if (point.Teacher > 0) segments.push({ type: 'Teacher', value: point.Teacher });

              return (
                <View key={index} style={styles.barWrapper}>
                  <View style={styles.barContainer}>
                    {segments.map((segment, segIndex) => {
                      const segmentHeight = getBarHeight(segment.value);
                      return (
                        <View
                          key={segIndex}
                          style={[
                            styles.barSegment,
                            {
                              height: segmentHeight,
                              backgroundColor: COLORS[segment.type as keyof typeof COLORS],
                            },
                          ]}
                        />
                      );
                    })}
                  </View>
                  <Text style={styles.barLabel} numberOfLines={1}>
                    {point.label}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>

      <View style={styles.legend}>
        {Object.entries(COLORS).map(([type, color]) => (
          <View key={type} style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: color }]} />
            <Text style={styles.legendText}>{type}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  scrollView: {
    marginBottom: 16,
  },
  chartContainer: {
    height: CHART_HEIGHT + 50,
    paddingHorizontal: 20,
    paddingTop: 10,
    position: 'relative',
  },
  goalLine: {
    position: 'absolute',
    left: 20,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 10,
  },
  goalLineDash: {
    flex: 1,
    height: 2,
    backgroundColor: '#FF9500',
    borderStyle: 'dashed',
    borderWidth: 1,
    borderColor: '#FF9500',
  },
  goalLineLabel: {
    fontSize: 11,
    color: '#FF9500',
    fontWeight: '600',
    marginLeft: 8,
    backgroundColor: '#F5F5F7',
    paddingHorizontal: 4,
  },
  barsContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: CHART_HEIGHT,
    marginTop: 10,
  },
  barWrapper: {
    width: BAR_WIDTH + BAR_SPACING,
    alignItems: 'center',
  },
  barContainer: {
    width: BAR_WIDTH,
    justifyContent: 'flex-end',
    minHeight: 4,
  },
  barSegment: {
    width: '100%',
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
  },
  barLabel: {
    fontSize: 10,
    color: '#8E8E93',
    marginTop: 6,
    textAlign: 'center',
    width: BAR_WIDTH + BAR_SPACING,
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 20,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendColor: {
    width: 12,
    height: 12,
    borderRadius: 2,
  },
  legendText: {
    fontSize: 12,
    color: '#1D1D1F',
  },
});
