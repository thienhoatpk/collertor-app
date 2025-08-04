import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
  TextInput,
  Dimensions,
  Platform,
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { useRoute, useNavigation } from '@react-navigation/native';
import Animated, { 
  FadeInDown, 
  FadeInUp, 
  SlideInRight,
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  interpolate,
  Extrapolate,
  runOnJS,
} from 'react-native-reanimated';
import { Button } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

import { updateTaskStatus, getStatus } from '../services/task';
import CustomAlert from '../components/CustomAlert';
import { useAppColors } from '../hooks/useAppColors';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { width, height } = Dimensions.get('window');

// --- Interface cho Task ---
interface Task {
  id: number;
  status: string;
  rotationDate: string;
  shift: {
    name: string;
  };
  position: {
    name: string;
    address: string;
    lat: string;
    lng: string;
  };
  actualTonnage?: number;
}

// --- Component TaskDetailScreen ---
export default function TaskDetailScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useAppColors();
  const [loading, setLoading] = useState(false);
  const scrollY = useSharedValue(0);

  // State cho CustomAlert
  const [showAlert, setShowAlert] = useState(false);
  const [alertMessage, setAlertMessage] = useState('');
  const [alertType, setAlertType] = useState<'success' | 'error'>('success');

  // Lấy dữ liệu công việc từ route params
  const { task } = route.params as { task: Task };

  // State cho số lượng rác thải (tonnage)
  const [tonnage, setTonnage] = useState<string>(task.actualTonnage ? String(task.actualTonnage) : '');
  const [isTonnageFocused, setIsTonnageFocused] = useState(false);

  const lat = parseFloat(task.position.lat);
  const lng = parseFloat(task.position.lng);
  const statusInfo = getStatus(task.status);

  // Animated styles for header
  const headerAnimatedStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      scrollY.value,
      [0, 100],
      [0, 1],
      Extrapolate.CLAMP
    );
    
    return {
      backgroundColor: `${colors.background}${Math.round(opacity * 255).toString(16).padStart(2, '0')}`,
    };
  });

  // Animated styles for floating button
  const buttonAnimatedStyle = useAnimatedStyle(() => {
    const translateY = interpolate(
      scrollY.value,
      [0, 100],
      [0, -10],
      Extrapolate.CLAMP
    );
    
    return {
      transform: [{ translateY }],
    };
  });

  useEffect(() => {
    // WebSocket connection setup
  }, []);

  // Xử lý hoàn thành công việc
  const handleComplete = async () => {
    if (task.status !== 'PENDING') {
      setAlertMessage('Công việc không thể hoàn thành ở trạng thái hiện tại.');
      setAlertType('error');
      setShowAlert(true);
      return;
    }

    const parsedTonnage = parseFloat(tonnage);
    if (isNaN(parsedTonnage) || parsedTonnage <= 0) {
      setAlertMessage('Vui lòng nhập số lượng rác thải hợp lệ (lớn hơn 0).');
      setAlertType('error');
      setShowAlert(true);
      return;
    }

    try {
      setLoading(true);
      await updateTaskStatus(task.id, parsedTonnage);
      setAlertMessage('Đã cập nhật trạng thái công việc thành công!');
      setAlertType('success');
      setShowAlert(true);
      setTimeout(() => {
        navigation.goBack();
      }, 1500);
    } catch (err) {
      setAlertMessage('Không thể cập nhật trạng thái công việc. Vui lòng thử lại.');
      setAlertType('error');
      setShowAlert(true);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleGoBack = () => {
    navigation.goBack();
  };

  const handleScroll = (event: any) => {
    scrollY.value = event.nativeEvent.contentOffset.y;
  };

  // Render info item với animation
  const renderInfoItem = (icon: string, label: string, value: string, delay: number, isIonIcon = false) => (
    <Animated.View 
      entering={SlideInRight.delay(delay).duration(400)}
      style={styles.infoItem}
    >
      <View style={[styles.iconContainer, { backgroundColor: `${colors.primary}15` }]}>
        {isIonIcon ? (
          <Ionicons name={icon as any} size={20} color={colors.primary} />
        ) : (
          <Icon name={icon} size={20} color={colors.primary} />
        )}
      </View>
      <View style={styles.infoContent}>
        <Text style={[styles.label, { color: colors.subText }]}>{label}</Text>
        <Text style={[styles.value, { color: colors.text }]}>{value}</Text>
      </View>
    </Animated.View>
  );

  return (
    <View style={[styles.wrapper, { backgroundColor: colors.background }]}>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor="transparent"
        translucent
      />

      {/* Enhanced Header với gradient */}
      <Animated.View style={[styles.header, headerAnimatedStyle, { paddingTop: insets.top + 10 }]}>
        <LinearGradient
          colors={[colors.background, `${colors.background}95`]}
          style={StyleSheet.absoluteFillObject}
        />
        <TouchableOpacity
          onPress={handleGoBack}
          style={[styles.backButton, { backgroundColor: `${colors.text}10` }]}
          hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
        >
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Chi tiết công việc</Text>
        <View style={styles.placeholder} />
      </Animated.View>

      {/* Custom Alert Component */}
      {showAlert && (
        <CustomAlert
          message={alertMessage}
          type={alertType}
          isVisible={showAlert}
          onClose={() => setShowAlert(false)}
        />
      )}

      {/* Enhanced Loading Overlay */}
      {loading && (
        <View style={[styles.overlayLoading, { backgroundColor: `${colors.background}E6` }]}>
          <View style={[styles.loadingContainer, { backgroundColor: colors.card }]}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[styles.overlayLoadingText, { color: colors.text }]}>Đang xử lý...</Text>
          </View>
        </View>
      )}

      <Animated.ScrollView
        style={styles.container}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 100 }
        ]}
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
      >
        {/* Enhanced Task Summary với gradient background */}
        <Animated.View 
          entering={FadeInUp.delay(100).duration(600)}
          style={[styles.taskSummaryContainer, { backgroundColor: colors.card }]}
        >
          <LinearGradient
            colors={[`${colors.primary}15`, `${colors.primary}05`]}
            style={styles.taskSummaryGradient}
          >
            <View style={styles.taskSummary}>
              <View style={styles.taskInfo}>
                <Text style={[styles.jobName, { color: colors.text }]} numberOfLines={2}>
                  Công việc #{task.id}
                </Text>
                <Text style={[styles.taskSubtitle, { color: colors.subText }]}>
                  {task.position.name}
                </Text>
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
                <Text style={[styles.statusText, { color: statusInfo.color }]}>
                  {statusInfo.label}
                </Text>
              </View>
            </View>
          </LinearGradient>
        </Animated.View>

        {/* Enhanced Info Box với animations */}
        <Animated.View 
          entering={FadeInDown.delay(200).duration(600)} 
          style={[styles.infoBox, { backgroundColor: colors.card, shadowColor: colors.shadow }]}
        >
          {renderInfoItem("place", "Vị trí", task.position.name, 300)}
          {renderInfoItem("home-work", "Địa chỉ", task.position.address, 350)}
          {renderInfoItem("event", "Ngày", task.rotationDate, 400)}
          {renderInfoItem("schedule", "Ca làm", task.shift.name, 450)}

          {/* Enhanced Tonnage Input */}
          <Animated.View 
            entering={SlideInRight.delay(500).duration(400)}
            style={styles.infoItem}
          >
            <View style={[styles.iconContainer, { backgroundColor: `${colors.primary}15` }]}>
              <Ionicons name="cube-outline" size={20} color={colors.primary} />
            </View>
            <View style={styles.infoContent}>
              <Text style={[styles.label, { color: colors.subText }]}>Số lượng xe:</Text>
              <TextInput
                style={[
                  styles.tonnageInput,
                  {
                    borderColor: isTonnageFocused ? colors.primary : colors.borderLight,
                    color: colors.text,
                    backgroundColor: colors.backgroundInput || colors.card,
                    borderWidth: isTonnageFocused ? 2 : 1,
                  },
                ]}
                onChangeText={(text) => setTonnage(text.replace(/[^0-9.]/g, ''))}
                value={tonnage}
                keyboardType="numeric"
                placeholder="Nhập số lượng xe"
                placeholderTextColor={colors.placeholder}
                returnKeyType="done"
                editable={task.status === 'PENDING'}
                onFocus={() => setIsTonnageFocused(true)}
                onBlur={() => setIsTonnageFocused(false)}
              />
            </View>
          </Animated.View>
        </Animated.View>

        {/* Enhanced Map Container */}
        <Animated.View 
          entering={FadeInDown.delay(300).duration(600)} 
          style={[styles.mapContainer, { shadowColor: colors.shadowMap || colors.shadow }]}
        >
          <View style={styles.mapHeader}>
            <Ionicons name="location" size={20} color={colors.primary} />
            <Text style={[styles.mapTitle, { color: colors.text }]}>Vị trí trên bản đồ</Text>
          </View>
          
          {lat !== 0 && lng !== 0 ? (
            <MapView
              style={styles.map}
              initialRegion={{
                latitude: lat,
                longitude: lng,
                latitudeDelta: 0.008,
                longitudeDelta: 0.008,
              }}
              showsUserLocation={false}
              loadingEnabled={true}
              loadingIndicatorColor={colors.primary}
              customMapStyle={isDark ? darkMapStyle : []}
            >
              <Marker
                coordinate={{ latitude: lat, longitude: lng }}
                title={task.position.name}
                description={task.position.address}
                pinColor={colors.primary}
              />
            </MapView>
          ) : (
            <View style={[styles.noMapData, { backgroundColor: colors.card, borderColor: colors.borderLight }]}>
              <Ionicons name="map-outline" size={50} color={colors.subText} />
              <Text style={[styles.noMapText, { color: colors.subText }]}>
                Không có dữ liệu bản đồ cho vị trí này.
              </Text>
            </View>
          )}
        </Animated.View>
      </Animated.ScrollView>

      {/* Enhanced Floating Button */}
      <Animated.View 
        style={[
          styles.floatingButtonWrapper, 
          { bottom: insets.bottom + 15 },
          buttonAnimatedStyle
        ]}
      >
        <Button
          mode="contained"
          loading={loading}
          disabled={loading || task.status !== 'PENDING' || !tonnage || parseFloat(tonnage) <= 0}
          onPress={handleComplete}
          style={[
            styles.floatingButton,
            {
              backgroundColor: colors.primary,
              shadowColor: colors.primary,
            },
            (task.status !== 'PENDING' || !tonnage || parseFloat(tonnage) <= 0) && { 
              opacity: 0.6 
            }
          ]}
          labelStyle={[styles.buttonLabel, { color: colors.buttonText || '#FFFFFF' }]}
          icon="check-circle"
        >
          Hoàn thành công việc
        </Button>
      </Animated.View>
    </View>
  );
}

// Dark map style for better experience
const darkMapStyle = [
  {
    "elementType": "geometry",
    "stylers": [{"color": "#242f3e"}]
  },
  {
    "elementType": "labels.text.fill",
    "stylers": [{"color": "#746855"}]
  },
  {
    "elementType": "labels.text.stroke",
    "stylers": [{"color": "#242f3e"}]
  }
];

// --- Enhanced Stylesheet ---
const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
  },
  overlayLoading: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10000,
  },
  loadingContainer: {
    padding: 30,
    borderRadius: 20,
    alignItems: 'center',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  overlayLoadingText: {
    marginTop: 15,
    fontSize: 16,
    fontWeight: '600',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 15,
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1000,
  },
  backButton: {
    padding: 12,
    borderRadius: 12,
    backdropFilter: 'blur(10px)',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    flex: 1,
    textAlign: 'center',
    marginLeft: -48,
  },
  placeholder: {
    width: 48,
  },
  container: {
    flex: 1,
    marginTop: 100,
  },
  content: {
    padding: 20,
  },
  taskSummaryContainer: {
    borderRadius: 20,
    marginBottom: 24,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 8,
  },
  taskSummaryGradient: {
    padding: 24,
  },
  taskSummary: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  taskInfo: {
    flex: 1,
    marginRight: 16,
  },
  jobName: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 4,
  },
  taskSubtitle: {
    fontSize: 16,
    fontWeight: '500',
    opacity: 0.8,
  },
  statusBadge: {
    borderWidth: 2,
    borderRadius: 25,
    paddingVertical: 8,
    paddingHorizontal: 20,
    justifyContent: 'center',
    alignItems: 'center',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  infoBox: {
    borderRadius: 20,
    padding: 24,
    marginBottom: 24,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 8,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  infoContent: {
    flex: 1,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  value: {
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 22,
  },
  tonnageInput: {
    height: 48,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    fontWeight: '600',
    marginTop: 4,
  },
  mapContainer: {
    borderRadius: 20,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.15,
    shadowRadius: 24,
    elevation: 10,
    marginBottom: 32,
  },
  mapHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    backdropFilter: 'blur(10px)',
  },
  mapTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginLeft: 8,
  },
  map: {
    height: 280,
  },
  noMapData: {
    height: 280,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 20,
    borderWidth: 2,
    borderStyle: 'dashed',
  },
  noMapText: {
    marginTop: 12,
    fontSize: 16,
    fontWeight: '500',
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  floatingButtonWrapper: {
    position: 'absolute',
    left: 20,
    right: 20,
    zIndex: 100,
    paddingBottom: 10,
  },
  floatingButton: {
    borderRadius: 16,
    paddingVertical: 12,
    elevation: 12,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
  },
  buttonLabel: {
    fontWeight: '700',
    fontSize: 16,
    letterSpacing: 0.5,
  },
});