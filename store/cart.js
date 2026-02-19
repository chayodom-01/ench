export const state = () => ({
  items: []
})

export const getters = {
  totalItems: state => state.items.length,
  // ปรับปรุงการคำนวณราคารวมให้ปลอดภัยขึ้น (รองรับ Number/String)
  totalPrice: state => {
    return state.items.reduce((total, item) => {
      const price = Number(item.price) || 0
      return total + price
    }, 0)
  }
}

export const mutations = {
  SET_ITEMS(state, items) {
    state.items = items
  },
  ADD_ITEM_LOCAL(state, item) {
    state.items.push(item)
  },
  REMOVE_ITEM_LOCAL(state, index) {
    state.items.splice(index, 1)
  },
  CLEAR_CART(state) {
    state.items = []
  }
}

export const actions = {
  // 1. โหลดตะกร้า
  async fetchCart({ commit }) {
    try {
      const { data: { user } } = await this.$supabase.auth.getUser()
      if (!user) return 

      const { data, error } = await this.$supabase
        .from('cart_items')
        .select('*, products(*)') 
      
      if (error) throw error

      // ตรวจสอบว่ามีข้อมูลสินค้ากลับมาจริงไหมก่อน Map
      const formattedItems = data.filter(item => item.products).map(item => ({
        cart_id: item.id,
        product_id: item.products.id,
        name: item.products.name,
        price: item.products.price,
        image_url: item.products.image_url,
        size: item.size,
        category: item.products.category
      }))

      commit('SET_ITEMS', formattedItems)
    } catch (error) {
      console.error('Fetch Cart Error:', error.message)
    }
  },

  // 2. เพิ่มสินค้า (แก้ไขปัญหา Error 400)
  async addItem({ commit }, item) {
    try {
      const { data: { user } } = await this.$supabase.auth.getUser()

      if (!user) {
        commit('ADD_ITEM_LOCAL', item)
        return
      }

      // แก้ไข: บังคับ Data Type ให้ตรงกับที่ Database ต้องการ
      const { data, error } = await this.$supabase
  .from('cart_items')
  .insert({
    user_id: user.id, // ต้องส่งค่านี้ไปด้วยเพื่อให้ตรงกับ Policy
    product_id: Number(item.id),
    size: String(item.size),
    quantity: 1
  })
        .select()

      if (error) throw error

      const newItem = { 
        ...item, 
        cart_id: data[0].id,
        product_id: item.id 
      }
      commit('ADD_ITEM_LOCAL', newItem)
      
      // การเรียก swal ใน Vuex ต้องใช้ window.$nuxt
      if (window.$nuxt && window.$nuxt.$swal) {
        window.$nuxt.$swal.fire({ icon: 'success', title: 'เพิ่มลงตะกร้าแล้ว', timer: 1000, showConfirmButton: false })
      }
    } catch (error) {
      console.error('Add Item Error:', error)
      if (window.$nuxt && window.$nuxt.$swal) {
        window.$nuxt.$swal.fire({ icon: 'error', title: 'ไม่สามารถเพิ่มสินค้าได้', text: error.message })
      }
    }
  },

  // 3. ลบสินค้าทีละชิ้น
  async removeItem({ commit, state }, index) {
    try {
      const item = state.items[index]
      const { data: { user } } = await this.$supabase.auth.getUser()

      if (user && item.cart_id) {
        const { error } = await this.$supabase
          .from('cart_items')
          .delete()
          .eq('id', item.cart_id)

        if (error) throw error
      }

      commit('REMOVE_ITEM_LOCAL', index)
    } catch (error) {
      console.error('Remove Item Error:', error.message)
    }
  },

  // 4. ล้างตะกร้า (เรียกใช้หลัง Checkout หรือ Logout)
  async clearCart({ commit }) {
    try {
      const { data: { user } } = await this.$supabase.auth.getUser()

      if (user) {
        // ล้างใน Database โดยอ้างอิง user_id
        const { error } = await this.$supabase
          .from('cart_items')
          .delete()
          .eq('user_id', user.id)
        
        if (error) throw error
      }

      // ล้างข้อมูลใน Vuex State ทันที
      commit('CLEAR_CART')
    } catch (error) {
      console.error('Clear Cart Error:', error.message)
    }
  }
}