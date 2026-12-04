include $(TOPDIR)/rules.mk

PKG_NAME:=luci-theme-argon
PKG_VERSION:=3.2.0
PKG_RELEASE:=8
PKG_LICENSE:=Apache-2.0
PKGARCH:=all
PKG_PROVIDES:=luci-app-argon-config

include $(INCLUDE_DIR)/package.mk

define Package/luci-theme-argon
  SECTION:=luci
  CATEGORY:=LuCI
  SUBMENU:=Themes
  TITLE:=Argon Aurora (snow mountain, dark glass)
  DEPENDS:=+luci-base +ucode +rpcd +ubus +jsonfilter +wget-any +ucode-mod-math
endef

define Build/Compile
endef

define Package/luci-theme-argon/install
	$(INSTALL_DIR) $(1)/www
	$(CP) $(CURDIR)/www/. $(1)/www/
	$(INSTALL_DIR) $(1)/usr
	$(CP) $(CURDIR)/usr/. $(1)/usr/
	$(INSTALL_DIR) $(1)/etc
	$(CP) $(CURDIR)/etc/. $(1)/etc/
	$(INSTALL_DIR) $(1)/lib
	$(CP) $(CURDIR)/lib/. $(1)/lib/
	$(INSTALL_DIR) $(1)/etc/uci-defaults
	$(INSTALL_BIN) $(CURDIR)/etc/uci-defaults/30_luci-theme-argon $(1)/etc/uci-defaults/30_luci-theme-argon
	$(INSTALL_DIR) $(1)/etc/init.d
	$(INSTALL_BIN) $(CURDIR)/etc/init.d/argon-traffic $(1)/etc/init.d/argon-traffic
	$(INSTALL_DIR) $(1)/etc/rc.d
	ln -sf ../init.d/argon-traffic $(1)/etc/rc.d/S99argon-traffic
	$(INSTALL_DIR) $(1)/usr/libexec
	$(INSTALL_BIN) $(CURDIR)/usr/libexec/argon-traffic-sampler $(1)/usr/libexec/argon-traffic-sampler
	$(INSTALL_DIR) $(1)/usr/libexec/rpcd
	$(INSTALL_BIN) $(CURDIR)/usr/libexec/rpcd/luci.argon $(1)/usr/libexec/rpcd/luci.argon
	$(INSTALL_BIN) $(CURDIR)/usr/libexec/rpcd/luci.argon_appearance $(1)/usr/libexec/rpcd/luci.argon_appearance
	$(INSTALL_BIN) $(CURDIR)/usr/libexec/rpcd/luci.argon_branding $(1)/usr/libexec/rpcd/luci.argon_branding
	$(INSTALL_BIN) $(CURDIR)/usr/libexec/rpcd/luci.argon_update $(1)/usr/libexec/rpcd/luci.argon_update
	$(INSTALL_BIN) $(CURDIR)/usr/libexec/rpcd/luci.argon_wallpaper $(1)/usr/libexec/rpcd/luci.argon_wallpaper
endef

$(eval $(call BuildPackage,luci-theme-argon))
