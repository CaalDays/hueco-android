import React, { useState, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  StatusBar,
  Platform,
} from 'react-native';

// Reemplaza estos valores por los de tu proyecto en Supabase (Settings > API)
const SUPABASE_URL = 'https://TU-PROYECTO.supabase.co';
const SUPABASE_ANON_KEY = 'TU-ANON-KEY';

const INITIAL_SPOTS = [
  {
    id: '1',
    title: 'Estacionamiento Subterráneo Providencia',
    address: 'Av. Providencia 1234, Providencia',
    price: 2500,
    unit: 'hora',
    type: 'Subterráneo',
    available: true,
    rating: '4.9',
    badge: 'Más popular',
  },
  {
    id: '2',
    title: 'Plaza Privada Las Condes',
    address: 'Av. Apoquindo 4500, Las Condes',
    price: 3000,
    unit: 'hora',
    type: 'Techado',
    available: true,
    rating: '4.8',
    badge: 'Vigilancia 24/7',
  },
  {
    id: '3',
    title: 'Cupo Mensual Santiago Centro',
    address: 'Huérfanos 890, Santiago',
    price: 95000,
    unit: 'mes',
    type: 'Edificio',
    available: true,
    rating: '4.7',
    badge: 'Ahorro mensual',
  },
  {
    id: '4',
    title: 'Estacionamiento Ñuñoa Plaza',
    address: 'Irarrázaval 3200, Ñuñoa',
    price: 1800,
    unit: 'hora',
    type: 'Exterior',
    available: true,
    rating: '4.6',
    badge: 'Acceso rápido',
  },
];

const formatCLP = (value) =>
  '$' + value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');

export default function App() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('Todos'); // Todos | hora | mes
  const [cart, setCart] = useState([]);
  const [cartVisible, setCartVisible] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [plate, setPlate] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const filteredSpots = useMemo(() => {
    return INITIAL_SPOTS.filter((spot) => {
      const matchesText =
        spot.title.toLowerCase().includes(search.toLowerCase()) ||
        spot.address.toLowerCase().includes(search.toLowerCase());
      const matchesFilter = filter === 'Todos' || spot.unit === filter;
      return matchesText && matchesFilter;
    });
  }, [search, filter]);

  const addToCart = (spot) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === spot.id);
      if (existing) {
        return prev.map((item) =>
          item.id === spot.id ? { ...item, qty: item.qty + 1 } : item
        );
      }
      return [...prev, { ...spot, qty: 1 }];
    });
  };

  const updateQty = (id, delta) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.id === id ? { ...item, qty: item.qty + delta } : item
        )
        .filter((item) => item.qty > 0)
    );
  };

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.qty, 0),
    [cart]
  );

  const cartTotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.qty, 0),
    [cart]
  );

  const handleCheckout = async () => {
    if (!customerName.trim() || !plate.trim()) {
      Alert.alert(
        'Faltan datos',
        'Ingresa tu nombre y la patente del vehículo para confirmar la reserva.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        customer_name: customerName.trim(),
        license_plate: plate.trim().toUpperCase(),
        total_clp: cartTotal,
        items: cart.map((i) => ({
          spot_id: i.id,
          title: i.title,
          unit: i.unit,
          qty: i.qty,
          unit_price: i.price,
        })),
        status: 'confirmed',
      };

      // Envío a Supabase si ya configuraste las credenciales
      if (
        SUPABASE_URL !== 'https://TU-PROYECTO.supabase.co' &&
        SUPABASE_ANON_KEY !== 'TU-ANON-KEY'
      ) {
        const res = await fetch(`${SUPABASE_URL}/rest/v1/bookings`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: SUPABASE_ANON_KEY,
            Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
            Prefer: 'return=minimal',
          },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error('Error al guardar en Supabase');
      }

      Alert.alert(
        '¡Reserva confirmada!',
        `Patente ${payload.license_plate} registrada.\nTotal: ${formatCLP(
          cartTotal
        )}`
      );
      setCart([]);
      setCustomerName('');
      setPlate('');
      setCartVisible(false);
    } catch (error) {
      Alert.alert(
        'Error',
        'No se pudo registrar la reserva. Revisa tu conexión o las llaves de Supabase.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" backgroundColor="#0F172A" />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.brand}>HUECO</Text>
          <Text style={styles.subtitle}>Arrienda tu estacionamiento al instante</Text>
        </View>
        <TouchableOpacity
          style={styles.cartButton}
          onPress={() => setCartVisible(true)}
          activeOpacity={0.85}
        >
          <Text style={styles.cartButtonText}>🛒</Text>
          {cartCount > 0 && (
            <View style={styles.cartBadge}>
              <Text style={styles.cartBadgeText}>{cartCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Buscador y Filtros */}
      <View style={styles.searchSection}>
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar por comuna o dirección..."
          placeholderTextColor="#94A3B8"
          value={search}
          onChangeText={setSearch}
        />
        <View style={styles.filterRow}>
          {[
            { key: 'Todos', label: 'Todos' },
            { key: 'hora', label: 'Por hora' },
            { key: 'mes', label: 'Mensual' },
          ].map((tab) => (
            <TouchableOpacity
              key={tab.key}
              style={[
                styles.filterChip,
                filter === tab.key && styles.filterChipActive,
              ]}
              onPress={() => setFilter(tab.key)}
            >
              <Text
                style={[
                  styles.filterText,
                  filter === tab.key && styles.filterTextActive,
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Lista de Estacionamientos */}
      <ScrollView
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      >
        {filteredSpots.map((spot) => (
          <View key={spot.id} style={styles.card}>
            <View style={styles.cardTop}>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{spot.badge}</Text>
              </View>
              <Text style={styles.rating}>★ {spot.rating}</Text>
            </View>

            <Text style={styles.cardTitle}>{spot.title}</Text>
            <Text style={styles.cardAddress}>{spot.address}</Text>
            <Text style={styles.cardMeta}>Tipo: {spot.type}</Text>

            <View style={styles.cardBottom}>
              <View>
                <Text style={styles.price}>{formatCLP(spot.price)}</Text>
                <Text style={styles.unit}>por {spot.unit}</Text>
              </View>
              <TouchableOpacity
                style={styles.addBtn}
                onPress={() => addToCart(spot)}
                activeOpacity={0.85}
              >
                <Text style={styles.addBtnText}>+ Agregar</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}

        {filteredSpots.length === 0 && (
          <Text style={styles.emptyText}>
            No encontramos estacionamientos para "{search}".
          </Text>
        )}
      </ScrollView>

      {/* Barra flotante de carrito */}
      {cartCount > 0 && (
        <TouchableOpacity
          style={styles.floatingBar}
          onPress={() => setCartVisible(true)}
          activeOpacity={0.9}
        >
          <Text style={styles.floatingText}>
            {cartCount} {cartCount === 1 ? 'cupo' : 'cupos'} en tu reserva
          </Text>
          <Text style={styles.floatingTotal}>{formatCLP(cartTotal)} →</Text>
        </TouchableOpacity>
      )}

      {/* Modal del Carrito de Compras */}
      <Modal
        visible={cartVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setCartVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Tu carrito de reservas</Text>
              <TouchableOpacity onPress={() => setCartVisible(false)}>
                <Text style={styles.closeText}>Cerrar</Text>
              </TouchableOpacity>
            </View>

            {cart.length === 0 ? (
              <View style={styles.emptyCart}>
                <Text style={styles.emptyCartTitle}>Tu carrito está vacío</Text>
                <Text style={styles.emptyCartSub}>
                  Agrega un estacionamiento por hora o mensual para reservar.
                </Text>
              </View>
            ) : (
              <ScrollView style={styles.cartList}>
                {cart.map((item) => (
                  <View key={item.id} style={styles.cartItem}>
                    <View style={{ flex: 1, paddingRight: 8 }}>
                      <Text style={styles.cartItemTitle}>{item.title}</Text>
                      <Text style={styles.cartItemPrice}>
                        {formatCLP(item.price)} / {item.unit}
                      </Text>
                    </View>
                    <View style={styles.qtyBox}>
                      <TouchableOpacity
                        style={styles.qtyBtn}
                        onPress={() => updateQty(item.id, -1)}
                      >
                        <Text style={styles.qtyBtnText}>−</Text>
                      </TouchableOpacity>
                      <Text style={styles.qtyNum}>{item.qty}</Text>
                      <TouchableOpacity
                        style={styles.qtyBtn}
                        onPress={() => updateQty(item.id, 1)}
                      >
                        <Text style={styles.qtyBtnText}>+</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}

                <View style={styles.formSection}>
                  <Text style={styles.formLabel}>Datos para la reserva</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="Tu nombre completo"
                    placeholderTextColor="#94A3B8"
                    value={customerName}
                    onChangeText={setCustomerName}
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Patente del vehículo (ej: ABCD12)"
                    placeholderTextColor="#94A3B8"
                    autoCapitalize="characters"
                    value={plate}
                    onChangeText={setPlate}
                  />
                </View>

                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>Total a pagar</Text>
                  <Text style={styles.totalValue}>{formatCLP(cartTotal)}</Text>
                </View>

                <TouchableOpacity
                  style={[
                    styles.checkoutBtn,
                    submitting && { opacity: 0.6 },
                  ]}
                  onPress={handleCheckout}
                  disabled={submitting}
                >
                  <Text style={styles.checkoutBtnText}>
                    {submitting ? 'Confirmando...' : 'Confirmar reserva'}
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
  },
  header: {
    backgroundColor: '#0F172A',
    paddingHorizontal: 20,
    paddingVertical: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  brand: {
    color: '#38BDF8',
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  subtitle: {
    color: '#CBD5E1',
    fontSize: 12,
    marginTop: 2,
  },
  cartButton: {
    backgroundColor: '#1E293B',
    padding: 10,
    borderRadius: 12,
    position: 'relative',
  },
  cartButtonText: {
    fontSize: 20,
  },
  cartBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    backgroundColor: '#10B981',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  cartBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '800',
  },
  searchSection: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  searchInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0F172A',
  },
  filterRow: {
    flexDirection: 'row',
    marginTop: 10,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
  },
  filterChipActive: {
    backgroundColor: '#0F172A',
  },
  filterText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  list: {
    padding: 16,
    paddingBottom: 95,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    elevation: 2,
    shadowColor: '#0F172A',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  badge: {
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: {
    color: '#0284C7',
    fontSize: 11,
    fontWeight: '700',
  },
  rating: {
    color: '#F59E0B',
    fontWeight: '700',
    fontSize: 13,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  cardAddress: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 3,
  },
  cardMeta: {
    fontSize: 12,
    color: '#475569',
    marginTop: 4,
  },
  cardBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  price: {
    fontSize: 20,
    fontWeight: '900',
    color: '#0F172A',
  },
  unit: {
    fontSize: 11,
    color: '#64748B',
  },
  addBtn: {
    backgroundColor: '#10B981',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },
  emptyText: {
    textAlign: 'center',
    color: '#64748B',
    marginTop: 30,
  },
  floatingBar: {
    position: 'absolute',
    bottom: 18,
    left: 16,
    right: 16,
    backgroundColor: '#0F172A',
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 6,
  },
  floatingText: {
    color: '#E2E8F0',
    fontSize: 14,
    fontWeight: '600',
  },
  floatingTotal: {
    color: '#38BDF8',
    fontSize: 16,
    fontWeight: '900',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#0F172A',
  },
  closeText: {
    color: '#0284C7',
    fontWeight: '700',
    fontSize: 14,
  },
  emptyCart: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyCartTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  emptyCartSub: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 6,
    textAlign: 'center',
  },
  cartList: {
    marginBottom: 10,
  },
  cartItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  cartItemTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  cartItemPrice: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  qtyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  qtyBtn: {
    paddingHorizontal: 10,
    paddingVertical: 2,
  },
  qtyBtnText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  qtyNum: {
    fontSize: 14,
    fontWeight: '800',
    minWidth: 20,
    textAlign: 'center',
    color: '#0F172A',
  },
  formSection: {
    marginTop: 16,
  },
  formLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
    fontSize: 14,
    color: '#0F172A',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#CBD5E1',
  },
  totalLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: '#475569',
  },
  totalValue: {
    fontSize: 22,
    fontWeight: '900',
    color: '#0F172A',
  },
  checkoutBtn: {
    backgroundColor: '#10B981',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 16,
  },
  checkoutBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
  },
});