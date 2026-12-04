include $(TOPDIR)/rules.mk

PKG_NAME:=luci-app-themeswitch
PKG_VERSION:=1.4
PKG_RELEASE:=1
PKG_LICENSE:=Apache-2.0
PKGARCH:=all

include $(INCLUDE_DIR)/package.mk

define Package/luci-app-themeswitch
  SECTION:=luci
  CATEGORY:=LuCI
  SUBMENU:=Applications
  TITLE:=Argon / Pocket2 theme switcher
  DEPENDS:=+luci-base +rpcd +ubus +ucode
endef

define Build/Compile
endef

define Package/luci-app-themeswitch/install
	$(INSTALL_DIR) $(1)/www
	$(CP) $(CURDIR)/www/. $(1)/www/
	$(INSTALL_DIR) $(1)/usr/share/luci/menu.d
	$(CP) $(CURDIR)/usr/share/luci/menu.d/. $(1)/usr/share/luci/menu.d/
	$(INSTALL_DIR) $(1)/usr/share/rpcd/acl.d
	$(CP) $(CURDIR)/usr/share/rpcd/acl.d/. $(1)/usr/share/rpcd/acl.d/
	$(INSTALL_DIR) $(1)/usr/libexec/rpcd
	$(INSTALL_BIN) $(CURDIR)/usr/libexec/rpcd/luci.themeswitch $(1)/usr/libexec/rpcd/luci.themeswitch
	$(INSTALL_DIR) $(1)/etc/uci-defaults
	$(INSTALL_BIN) $(CURDIR)/etc/uci-defaults/98-theme-default $(1)/etc/uci-defaults/98-theme-default
endef

$(eval $(call BuildPackage,luci-app-themeswitch))
