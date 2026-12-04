include $(TOPDIR)/rules.mk

PKG_NAME:=luci-theme-pocket2
PKG_VERSION:=1.201
PKG_RELEASE:=1
PKG_LICENSE:=Apache-2.0
PKGARCH:=all

include $(INCLUDE_DIR)/package.mk

define Package/luci-theme-pocket2
  SECTION:=luci
  CATEGORY:=LuCI
  SUBMENU:=Themes
  TITLE:=Pocket 2 (mobile-first LuCI theme)
  DEPENDS:=+luci-base +rpcd +ubus
endef

define Build/Compile
endef

define Package/luci-theme-pocket2/install
	$(INSTALL_DIR) $(1)/usr/share/ucode/luci/template/themes
	$(CP) ./ucode/template/themes/pocket2 $(1)/usr/share/ucode/luci/template/themes/
	$(INSTALL_DIR) $(1)/www/luci-static/pocket2
	$(CP) ./htdocs/luci-static/pocket2/* $(1)/www/luci-static/pocket2/
	$(INSTALL_DIR) $(1)/www/luci-static/resources/view/pocket2
	$(CP) ./htdocs/luci-static/resources/view/pocket2/* $(1)/www/luci-static/resources/view/pocket2/
	$(INSTALL_DIR) $(1)/usr/libexec/rpcd
	$(INSTALL_BIN) ./root/usr/libexec/rpcd/luci.pocket2 $(1)/usr/libexec/rpcd/luci.pocket2
	$(INSTALL_DIR) $(1)/usr/share/luci/menu.d
	$(CP) ./root/usr/share/luci/menu.d/luci-theme-pocket2.json $(1)/usr/share/luci/menu.d/
	$(INSTALL_DIR) $(1)/usr/share/rpcd/acl.d
	$(CP) ./root/usr/share/rpcd/acl.d/luci-theme-pocket2.json $(1)/usr/share/rpcd/acl.d/
	$(INSTALL_DIR) $(1)/etc/uci-defaults
	$(CP) ./root/etc/uci-defaults/30_luci-theme-pocket2 $(1)/etc/uci-defaults/
endef

$(eval $(call BuildPackage,luci-theme-pocket2))
