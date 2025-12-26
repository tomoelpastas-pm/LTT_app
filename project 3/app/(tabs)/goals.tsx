import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { supabase, Goal, Lesson } from '@/lib/supabase';

export default function GoalsScreen() {
  const [yearlyGoal, setYearlyGoal] = useState('0');
  const [currentGoal, setCurrentGoal] = useState<Goal | null>(null);
  const [totalHours, setTotalHours] = useState(0);
  const [monthHours, setMonthHours] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchGoalAndStats();
  }, []);

  const fetchGoalAndStats = async () => {
    setLoading(true);
    try {
      const { data: goalData, error: goalError } = await supabase
        .from('goals')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (goalError) throw goalError;

      if (goalData) {
        setCurrentGoal(goalData);
        setYearlyGoal(goalData.yearly_hours_goal.toString());
      }

      const now = new Date();
      const yearStart = new Date(now.getFullYear(), 0, 1).toISOString();
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

      const { data: yearLessons, error: yearError } = await supabase
        .from('lessons')
        .select('*')
        .not('end_time', 'is', null)
        .gte('start_time', yearStart);

      if (yearError) throw yearError;

      const { data: monthLessons, error: monthError } = await supabase
        .from('lessons')
        .select('*')
        .not('end_time', 'is', null)
        .gte('start_time', monthStart);

      if (monthError) throw monthError;

      const calculateHours = (lessons: Lesson[]) => {
        return lessons.reduce((total, lesson) => {
          if (lesson.end_time) {
            const start = new Date(lesson.start_time).getTime();
            const end = new Date(lesson.end_time).getTime();
            return total + (end - start) / (1000 * 60 * 60);
          }
          return total;
        }, 0);
      };

      setTotalHours(calculateHours(yearLessons || []));
      setMonthHours(calculateHours(monthLessons || []));
    } catch (error) {
      console.error('Error fetching goal and stats:', error);
      Alert.alert('Error', 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const saveGoal = async () => {
    const goalValue = parseFloat(yearlyGoal);

    if (isNaN(goalValue) || goalValue < 0) {
      Alert.alert('Invalid Input', 'Please enter a valid number');
      return;
    }

    setSaving(true);
    try {
      if (currentGoal) {
        const { error } = await supabase
          .from('goals')
          .update({
            yearly_hours_goal: goalValue,
            updated_at: new Date().toISOString(),
          })
          .eq('id', currentGoal.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('goals')
          .insert([{ yearly_hours_goal: goalValue }]);

        if (error) throw error;
      }

      await fetchGoalAndStats();
      Alert.alert('Success', 'Goal updated successfully');
    } catch (error) {
      console.error('Error saving goal:', error);
      Alert.alert('Error', 'Failed to save goal');
    } finally {
      setSaving(false);
    }
  };

  const formatHours = (hours: number) => {
    return hours.toFixed(1);
  };

  const getProgressPercentage = (current: number, goal: number) => {
    if (goal === 0) return 0;
    return Math.min((current / goal) * 100, 100);
  };

  const monthlyGoal = parseFloat(yearlyGoal) / 12;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Practice Goals</Text>

        <View style={styles.goalInputSection}>
          <Text style={styles.label}>Yearly Goal (hours)</Text>
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.input}
              value={yearlyGoal}
              onChangeText={setYearlyGoal}
              keyboardType="numeric"
              placeholder="Enter yearly goal"
              placeholderTextColor="#8E8E93"
            />
            <TouchableOpacity
              style={[styles.saveButton, saving && styles.saveButtonDisabled]}
              onPress={saveGoal}
              disabled={saving}>
              <Text style={styles.saveButtonText}>
                {saving ? 'Saving...' : 'Save Goal'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {loading ? (
          <Text style={styles.loadingText}>Loading...</Text>
        ) : (
          <>
            <View style={styles.progressSection}>
              <Text style={styles.sectionTitle}>Yearly Progress</Text>
              <View style={styles.progressCard}>
                <View style={styles.progressHeader}>
                  <View>
                    <Text style={styles.progressValue}>
                      {formatHours(totalHours)}h
                    </Text>
                    <Text style={styles.progressLabel}>Current</Text>
                  </View>
                  <View style={styles.divider} />
                  <View>
                    <Text style={styles.progressValue}>
                      {formatHours(parseFloat(yearlyGoal))}h
                    </Text>
                    <Text style={styles.progressLabel}>Goal</Text>
                  </View>
                </View>

                <View style={styles.progressBarContainer}>
                  <View
                    style={[
                      styles.progressBarFill,
                      {
                        width: `${getProgressPercentage(totalHours, parseFloat(yearlyGoal))}%`,
                      },
                    ]}
                  />
                </View>

                <Text style={styles.progressPercentage}>
                  {getProgressPercentage(totalHours, parseFloat(yearlyGoal)).toFixed(1)}% Complete
                </Text>

                <Text style={styles.remainingText}>
                  {formatHours(Math.max(0, parseFloat(yearlyGoal) - totalHours))}h remaining
                </Text>
              </View>
            </View>

            <View style={styles.progressSection}>
              <Text style={styles.sectionTitle}>Monthly Progress</Text>
              <View style={styles.progressCard}>
                <View style={styles.progressHeader}>
                  <View>
                    <Text style={styles.progressValue}>
                      {formatHours(monthHours)}h
                    </Text>
                    <Text style={styles.progressLabel}>This Month</Text>
                  </View>
                  <View style={styles.divider} />
                  <View>
                    <Text style={styles.progressValue}>
                      {formatHours(monthlyGoal)}h
                    </Text>
                    <Text style={styles.progressLabel}>Monthly Goal</Text>
                  </View>
                </View>

                <View style={styles.progressBarContainer}>
                  <View
                    style={[
                      styles.progressBarFill,
                      {
                        width: `${getProgressPercentage(monthHours, monthlyGoal)}%`,
                        backgroundColor: '#34C759',
                      },
                    ]}
                  />
                </View>

                <Text style={styles.progressPercentage}>
                  {getProgressPercentage(monthHours, monthlyGoal).toFixed(1)}% Complete
                </Text>

                <Text style={styles.remainingText}>
                  {formatHours(Math.max(0, monthlyGoal - monthHours))}h remaining
                </Text>
              </View>
            </View>
          </>
        )}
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
    marginBottom: 30,
  },
  goalInputSection: {
    marginBottom: 30,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1D1D1F',
    marginBottom: 12,
  },
  inputContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  input: {
    flex: 1,
    backgroundColor: '#FFF',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontSize: 16,
    color: '#1D1D1F',
    borderWidth: 2,
    borderColor: '#E5E5EA',
  },
  saveButton: {
    backgroundColor: '#007AFF',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 24,
    justifyContent: 'center',
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFF',
  },
  loadingText: {
    fontSize: 16,
    color: '#8E8E93',
    textAlign: 'center',
    paddingVertical: 40,
  },
  progressSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1D1D1F',
    marginBottom: 16,
  },
  progressCard: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
  },
  progressValue: {
    fontSize: 32,
    fontWeight: '700',
    color: '#1D1D1F',
    textAlign: 'center',
    marginBottom: 4,
  },
  progressLabel: {
    fontSize: 14,
    color: '#8E8E93',
    textAlign: 'center',
  },
  divider: {
    width: 1,
    backgroundColor: '#E5E5EA',
  },
  progressBarContainer: {
    height: 12,
    backgroundColor: '#E5E5EA',
    borderRadius: 6,
    overflow: 'hidden',
    marginBottom: 12,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#007AFF',
    borderRadius: 6,
  },
  progressPercentage: {
    fontSize: 18,
    fontWeight: '700',
    color: '#007AFF',
    textAlign: 'center',
    marginBottom: 8,
  },
  remainingText: {
    fontSize: 14,
    color: '#8E8E93',
    textAlign: 'center',
  },
});
