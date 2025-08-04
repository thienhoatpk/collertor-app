import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  SafeAreaView,
  Pressable,
  Animated,
  ActivityIndicator,
  TouchableOpacity,
  StatusBar,
  Dimensions,
} from 'react-native';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { BlurView } from '@react-native-community/blur';

import { fetchTasks, getStatus, getShift } from '../services/task';
import ErrorMessage from '../components/ErrorMessage';
import { useAppColors } from '../hooks/useAppColors';

const { width } = Dimensions.get('window');

interface Task {
  id: number;
  status: number;
  rotationDate: string;
  shift: { id: number };
  position: {
    name: string;
    address: string;
  };
}

const HomeScreen: React.FC = () => {
  const { colors } = useAppColors();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showPicker, setShowPicker] = useState(false);
  const [isButtonDisabled, setIsButtonDisabled] = useState(false);

  const navigation = useNavigation<any>();

  const formatDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};


  const formatDisplayDate = (date: Date): string => {
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const loadTasks = useCallback(async (date = selectedDate) => {
    try {
      setError('');
      setLoading(true);
      const data = await fetchTasks(formatDate(date));
      setTasks(data);
    } catch {
      setError('Không thể tải dữ liệu. Vui lòng thử lại.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedDate]);

  useFocusEffect(
    useCallback(() => {
      loadTasks();
    }, [loadTasks])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadTasks();
  };

  const handleDateConfirm = (date: Date) => {
    setShowPicker(false);
    setSelectedDate(date);
    loadTasks(date);
  };

  const handleDateCancel = () => setShowPicker(false);

  const toggleDatePicker = () => {
    if (isButtonDisabled) return;
    setIsButtonDisabled(true);
    setShowPicker(true);
    setTimeout(() => setIsButtonDisabled(false), 500);
  };

  const renderItem = ({ item, index }: { item: Task; index: number }) => {
    const scale = new Animated.Value(1);
    const opacity = new Animated.Value(1);

    const onPressIn = () => {
      Animated.parallel([
        Animated.spring(scale, {
          toValue: 0.96,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.8,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start();
    };

    const onPressOut = () => {
      Animated.parallel([
        Animated.spring(scale, {
          toValue: 1,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start();
    };

    const statusInfo = getStatus(item.status);
    const shiftInfo = getShift(item.shift.id);

    return (
      <Pressable
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        onPress={() => navigation.navigate('TaskDetail', { task: item })}
        style={[styles.cardContainer, { zIndex: -index }]}
      >
        <Animated.View
          style={[
            styles.card,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              transform: [{ scale }],
              opacity,
            },
          ]}
        >
          {/* Gradient overlay */}
          <View style={[styles.gradientOverlay, { backgroundColor: `${colors.primary}08` }]} />
          
          <View style={styles.cardHeader}>
            <View style={styles.taskIdContainer}>
              <Text style={[styles.taskIdLabel, { color: colors.subText }]}>TASK</Text>
              <Text style={[styles.taskId, { color: colors.text }]}>#{item.id}</Text>
            </View>
            
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor: statusInfo.backgroundColor,
                  borderColor: statusInfo.borderColor,
                },
              ]}
            >
              <View style={[styles.statusDot, { backgroundColor: statusInfo.color }]} />
              <Text style={[styles.statusText, { color: statusInfo.color }]}>
                {statusInfo.label}
              </Text>
            </View>
          </View>

          <View style={styles.cardContent}>
            <View style={styles.positionSection}>
              <Text style={[styles.positionName, { color: colors.text }]}>
                {item.position.name}
              </Text>
              <Text style={[styles.positionAddress, { color: colors.subText }]} numberOfLines={2}>
                {item.position.address}
              </Text>
            </View>

            <View style={styles.dateShiftSection}>
              {/* <View style={styles.dateContainer}>
                <Text style={[styles.dateLabel, { color: colors.subText }]}>Ngày làm</Text>
                <Text style={[styles.dateText, { color: colors.text }]}>
                  {formatDisplayDate(new Date(item.rotationDate))}
                </Text>
              </View> */}
              
              {/* <View style={[styles.shiftContainer, { backgroundColor: `${shiftInfo.color}15` }]}>
                <Text style={[styles.shiftText, { color: shiftInfo.color }]}>
                  {shiftInfo.label}
                </Text>
              </View> */}
            </View>
          </View>
        </Animated.View>
      </Pressable>
    );
  };

  const renderHeader = () => (
    <View style={styles.headerContainer}>
      <Text style={[styles.headerTitle, { color: colors.text }]}>
        Công việc ngày: {formatDisplayDate(selectedDate)}
      </Text>
      
    </View>
  );

  const renderDatePicker = () => (
    <View style={styles.datePickerContainer}>
      <TouchableOpacity
        onPress={toggleDatePicker}
        style={[
          styles.datePickerButton,
          { 
            backgroundColor: colors.card,
            borderColor: colors.border,
            shadowColor: colors.text,
          },
        ]}
        disabled={isButtonDisabled}
      >
        <View style={styles.datePickerContent}>
          <Text style={[styles.datePickerLabel, { color: colors.subText }]}>
            Chọn ngày
          </Text>
          <Text style={[styles.datePickerText, { color: colors.text }]}>
            CV ngày: {formatDisplayDate(selectedDate)}
          </Text>
        </View>
        <View style={[styles.calendarIcon, { backgroundColor: colors.primary }]}>
          <Text style={styles.calendarIconText}>📅</Text>
        </View>
      </TouchableOpacity>

      <DateTimePickerModal
        isVisible={showPicker}
        mode="date"
        date={selectedDate}
        onConfirm={handleDateConfirm}
        onCancel={handleDateCancel}
        locale="vi_VN"
      />
    </View>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyStateContainer}>
      <View style={[styles.emptyStateIcon, { backgroundColor: `${colors.primary}15` }]}>
        <Text style={styles.emptyStateEmoji}>📋</Text>
      </View>
      <Text style={[styles.emptyStateTitle, { color: colors.text }]}>
        Không có công việc
      </Text>
      <Text style={[styles.emptyStateSubtitle, { color: colors.subText }]}>
        Hãy chọn ngày khác để xem công việc
      </Text>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <StatusBar barStyle="light-content" backgroundColor={colors.background} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.primary || '#2980b9'} />
          <Text style={[styles.loadingText, { color: colors.subText }]}>
            Đang tải dữ liệu...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />
      
      <ErrorMessage message={error} onHide={() => setError('')} />

      <FlatList
        data={tasks}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderItem}
        ListHeaderComponent={
          <>
            {renderHeader()}
            {renderDatePicker()}
          </>
        }
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        refreshing={refreshing}
        onRefresh={onRefresh}
        ListEmptyComponent={renderEmptyState}
      />
    </SafeAreaView>
  );
};

export default HomeScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingVertical:40
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
  headerContainer: {
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 4,
    margin: 'auto'
  },
  headerSubtitle: {
    fontSize: 16,
    fontWeight: '400',
  },
  datePickerContainer: {
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  datePickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  datePickerContent: {
    flex: 1,
  },
  datePickerLabel: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  datePickerText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  calendarIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calendarIconText: {
    fontSize: 20,
  },
  listContainer: {
    paddingBottom: 24,
  },
  cardContainer: {
    marginHorizontal: 24,
    marginBottom: 16,
  },
  card: {
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
    overflow: 'hidden',
  },
  gradientOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 60,
    borderRadius: 20,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  taskIdContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    // backgroundColor: '#000000',
    borderWidth:1,
    paddingHorizontal:12 ,
    paddingVertical:2 ,
    borderRadius:20
  },
  taskIdLabel: {
    fontSize: 10,
    fontWeight: '600',
    marginRight: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  taskId: {
    fontSize: 14,
    fontWeight: '800',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 20,
    paddingVertical: 5,
    paddingHorizontal: 10,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 6,
  },
  statusText: {
    fontWeight: '600',
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  cardContent: {
    gap: 16,
  },
  positionSection: {
    gap: 8,
  },
  positionName: {
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 22,
  },
  positionAddress: {
    fontSize: 14,
    lineHeight: 18,
  },
  dateShiftSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  dateContainer: {
    flex: 1,
  },
  dateLabel: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  dateText: {
    fontSize: 12,
    fontWeight: '600',
  },
  shiftContainer: {
    borderRadius: 20,
    paddingVertical: 5,
    paddingHorizontal: 20,
  },
  shiftText: {
    fontSize: 14,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  emptyStateContainer: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 24,
  },
  emptyStateIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  emptyStateEmoji: {
    fontSize: 40,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8,
  },
  emptyStateSubtitle: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 22,
  },
});