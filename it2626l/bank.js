(function (root) {
  const SENSITIVE = new Set([
    "HQ", "BR1", "HQadmin", "HQ101", "HQconsole",
    "BR2-pass", "HQpass", "BR1pass", "BR1-pass"
  ]);

  function tokens(s) {
    return String(s)
      .replace(/^\s*(?:[A-Za-z0-9()./_-]+[>#]|Password:)\s+/, "")
      .trim()
      .replace(/\s+/g, " ")
      .split(" ")
      .filter(Boolean);
  }

  function matches(input, form) {
    const a = tokens(input);
    const b = tokens(form);
    if (a.length !== b.length) return false;
    for (let i = 0; i < b.length; i++) {
      if (SENSITIVE.has(b[i])) {
        if (a[i] !== b[i]) return false;
      } else if (a[i].toLowerCase() !== b[i].toLowerCase()) {
        return false;
      }
    }
    return true;
  }

  function accepted(input, forms) {
    return forms.some((form) => matches(input, form));
  }

  function line(prompt, cue, answer, why, accept) {
    return { prompt, cue, answer, why, accept: accept || [answer] };
  }

  const PARTS = [
    {
      id: "enter-hq",
      n: "PART 1",
      title: "Get onto HQ",
      blurb: "From BR2's console, SSH to HQ and reach privileged mode. Six lines.",
      lines: [
        line("BR2>", "You are on BR2's console. Enter privileged mode.", "enable",
          "enable moves you from user mode, the BR2> prompt, into privileged mode, the BR2# prompt.",
          ["enable", "en"]),
        line("Password:", "BR2 is asking for its enable secret.", "BR2-pass",
          "BR2's enable secret is BR2-pass. Enable secrets on the branch routers keep the dash."),
        line("BR2#", "From BR2, open an SSH session to HQ as admin.", "ssh -l admin 192.168.0.225",
          "HQ's address is 192.168.0.225 and the SSH username is admin. The -l flag sets that login name. BR1 is the next address, 192.168.0.226."),
        line("Password:", "HQ is asking for the admin SSH password.", "HQpass",
          "HQ's SSH password is HQpass. This is the login for the admin account, typed before you ever enable."),
        line("HQ>", "The SSH session landed in user mode. Enter privileged mode.", "enable",
          "SSH drops you at HQ>, which cannot change the configuration. enable is the step that reaches HQ#.",
          ["enable", "en"]),
        line("Password:", "HQ is asking for its enable password.", "HQ101",
          "HQ's enable password is HQ101. The same 101 shows up again as the FTP password.")
      ]
    },
    {
      id: "hq-interfaces",
      n: "PART 2",
      title: "HQ interfaces",
      blurb: "Name the router, address the LAN and the WAN, and mark NAT inside and outside. Twelve lines.",
      lines: [
        line("HQ#", "Enter global configuration.", "configure terminal",
          "configure terminal opens global configuration, the HQ(config)# prompt, where the hostname, routes, and interface commands begin.",
          ["configure terminal", "config terminal", "config t", "conf t", "configure t"]),
        line("HQ(config)#", "Set the router name to HQ.", "hostname HQ",
          "hostname HQ is what puts HQ in the prompt. The activity's answer block starts with this name."),
        line("HQ(config)#", "Open the LAN interface.", "interface GigabitEthernet0/0",
          "GigabitEthernet0/0 is HQ's LAN interface. The address you put on it is the gateway for the 192.168.0.0/25 network.",
          ["interface GigabitEthernet0/0", "interface gi0/0", "interface g0/0", "int gi0/0", "int g0/0"]),
        line("HQ(config-if)#", "Give that LAN interface its address.", "ip address 192.168.0.1 255.255.255.128",
          "192.168.0.1 with mask 255.255.255.128 is the /25 LAN gateway. The network runs from 192.168.0.0 through 192.168.0.127. The activity scores this address on the saved config."),
        line("HQ(config-if)#", "Mark this LAN interface as NAT inside.", "ip nat inside",
          "ip nat inside means hosts on this LAN are the ones whose addresses get translated when they leave for the ISP."),
        line("HQ(config-if)#", "Bring the LAN interface up.", "no shutdown",
          "no shutdown turns the interface on. An address on an interface that is still shut down does not pass traffic.",
          ["no shutdown", "no shut"]),
        line("HQ(config-if)#", "Open the second LAN interface.", "interface GigabitEthernet0/1",
          "GigabitEthernet0/1 is the other inside link. This block gives it no address. It only needs the NAT flag.",
          ["interface GigabitEthernet0/1", "interface gi0/1", "interface g0/1", "int gi0/1", "int g0/1"]),
        line("HQ(config-if)#", "Mark the second LAN interface as NAT inside.", "ip nat inside",
          "Gi0/1 is inside NAT as well. The saved config is checked for an inside flag on both LAN interfaces."),
        line("HQ(config-if)#", "Open the WAN interface toward the ISP.", "interface Serial0/0/0",
          "Serial0/0/0 is the physical link to the ISP. The tunnel later names this same interface as its source.",
          ["interface Serial0/0/0", "interface se0/0/0", "interface s0/0/0", "int se0/0/0", "int s0/0/0"]),
        line("HQ(config-if)#", "Give the WAN interface its public address.", "ip address 100.100.100.2 255.255.255.252",
          "100.100.100.2/30 is HQ's public WAN address. The mask 255.255.255.252 is a /30, so the only usable hosts are .1 and .2, and HQ takes .2."),
        line("HQ(config-if)#", "Mark the WAN interface as NAT outside.", "ip nat outside",
          "ip nat outside marks the ISP side. Translation happens as traffic crosses from an inside interface to this one."),
        line("HQ(config-if)#", "Bring the WAN interface up.", "no shutdown",
          "The serial link has to be up. The tunnel source and the default route both depend on Serial0/0/0.",
          ["no shutdown", "no shut"])
      ]
    },
    {
      id: "hq-tunnel",
      n: "PART 3",
      title: "HQ tunnel",
      blurb: "Build Tunnel0 across to the disaster-recovery site. Four lines, and the activity scores each one.",
      lines: [
        line("HQ(config-if)#", "Open Tunnel0.", "interface Tunnel0",
          "Tunnel0 is the GRE tunnel to the disaster-recovery site, on network 50.50.50.0/30. The activity scores this line on the running config and again on the saved config.",
          ["interface Tunnel0", "interface tu0", "int tu0"]),
        line("HQ(config-if)#", "Address your end of the tunnel.", "ip address 50.50.50.1 255.255.255.252",
          "HQ owns 50.50.50.1 on the tunnel. The far end is 50.50.50.2. The mask is /30, written 255.255.255.252."),
        line("HQ(config-if)#", "Set the tunnel source to the WAN interface.", "tunnel source Serial0/0/0",
          "The tunnel rides on the WAN link you just addressed, so the source is Serial0/0/0.",
          ["tunnel source Serial0/0/0", "tunnel source se0/0/0", "tunnel source s0/0/0"]),
        line("HQ(config-if)#", "Set the tunnel destination.", "tunnel destination 200.200.200.2",
          "200.200.200.2 is the public address of the disaster-recovery router. The hook is 50 to 200: your tunnel address starts with 50, and the destination starts with 200.")
      ]
    },
    {
      id: "hq-routing",
      n: "PART 4",
      title: "HQ routing and NAT",
      blurb: "Advertise the LAN and the tunnel, share a default route, and turn on PAT. Eight lines.",
      lines: [
        line("HQ(config-if)#", "Start OSPF process 10.", "router ospf 10",
          "router ospf 10 starts the process this lab uses on every router. The process number is 10."),
        line("HQ(config-router)#", "Advertise HQ's LAN into area 0.", "network 192.168.0.0 0.0.0.127 area 0",
          "This covers the LAN. A wildcard is 255 minus each mask octet, so 255.255.255.128 becomes 0.0.0.127. Area 0 is the backbone."),
        line("HQ(config-router)#", "Advertise the tunnel network into area 0.", "network 50.50.50.0 0.0.0.3 area 0",
          "This covers the tunnel. The /30 mask 255.255.255.252 inverts to the wildcard 0.0.0.3."),
        line("HQ(config-router)#", "Share HQ's default route with the other routers.", "default-information originate",
          "default-information originate advertises HQ's default route into OSPF, which is how BR1 and BR2 learn the way out. The activity gives this line 5 points on the running config and 5 on the saved config."),
        line("HQ(config-router)#", "Leave router configuration.", "exit",
          "exit steps back to global configuration, HQ(config)#, where the ACL, the NAT statement, and the static route are entered."),
        line("HQ(config)#", "Permit the LAN in access list 12.", "access-list 12 permit 192.168.0.0 0.0.0.255",
          "ACL 12 chooses who NAT may translate. Wildcard 0.0.0.255 matches the whole 192.168.0.0/24, which includes HQ's LAN."),
        line("HQ(config)#", "Turn on PAT out the WAN interface.", "ip nat inside source list 12 interface Serial0/0/0 overload",
          "This is PAT. Hosts matched by list 12 share the Serial0/0/0 address, and overload is the keyword that allows the sharing.",
          ["ip nat inside source list 12 interface Serial0/0/0 overload", "ip nat inside source list 12 interface s0/0/0 overload"]),
        line("HQ(config)#", "Add a default route out the WAN interface.", "ip route 0.0.0.0 0.0.0.0 Serial0/0/0",
          "A default route of 0.0.0.0 0.0.0.0 sends unknown destinations out Serial0/0/0. OSPF can only share a default route that already exists on HQ.",
          ["ip route 0.0.0.0 0.0.0.0 Serial0/0/0", "ip route 0.0.0.0 0.0.0.0 s0/0/0"])
      ]
    },
    {
      id: "hq-save",
      n: "PART 5",
      title: "HQ clock, console, save",
      blurb: "Set the clock, lock the console, save, then add the FTP login. Thirteen lines.",
      lines: [
        line("HQ(config)#", "Point HQ at its NTP server.", "ntp server 8.8.8.100",
          "HQ takes time from 8.8.8.100. It has the shape of 8.8.8.8 with 100 at the end. The activity scores it 10 points now and 10 again after you save."),
        line("HQ(config)#", "Open the console line.", "line con 0",
          "line con 0 selects the console so the password and the login command apply to someone plugged into the router."),
        line("HQ(config-line)#", "Set the console password.", "password HQconsole",
          "The console password is HQconsole. It belongs to the console port, separate from the SSH password and the enable password."),
        line("HQ(config-line)#", "Make the console ask for that password.", "login",
          "login is what makes the console actually prompt. The password command only stores the word."),
        line("HQ(config-line)#", "Leave line configuration.", "exit",
          "exit returns to global configuration so you can set the configuration register."),
        line("HQ(config)#", "Set the configuration register.", "config-register 0x2102",
          "0x2102 is the normal boot setting: load the IOS from flash and apply the startup configuration."),
        line("HQ(config)#", "Return to privileged mode.", "end",
          "end leaves configuration mode and returns to the HQ# prompt. write memory is typed there."),
        line("HQ#", "Save the running configuration.", "write memory",
          "write memory copies the running configuration into the startup configuration. The activity grades that saved copy separately, so the tunnel, NAT, OSPF, and NTP lines score a second time only after this save.",
          ["write memory", "write", "wr", "copy running-config startup-config", "copy run start"]),
        line("HQ#", "Enter global configuration again.", "configure terminal",
          "The save left you at HQ#. The FTP commands are global configuration, so configure terminal goes back in.",
          ["configure terminal", "config terminal", "config t", "conf t", "configure t"]),
        line("HQ(config)#", "Set the FTP username.", "ip ftp username HQadmin",
          "The backup server expects the username HQadmin. BR1 uses this same account. On HQ the activity scores the username 10 points."),
        line("HQ(config)#", "Set the FTP password.", "ip ftp password HQ101",
          "The FTP password is HQ101, the same value as HQ's enable password. The activity scores this line 10 points."),
        line("HQ(config)#", "Return to privileged mode.", "end",
          "end returns to HQ#, which is the mode the closing exit has to be typed from."),
        line("HQ#", "Leave the SSH session.", "exit",
          "From HQ#, exit closes SSH and drops you back on BR2. The next part starts there, aimed at BR1.")
      ]
    },
    {
      id: "enter-br1",
      n: "PART 6",
      title: "Get onto BR1",
      blurb: "From BR2, SSH to BR1 and reach privileged mode. Four lines.",
      lines: [
        line("BR2#", "From BR2, open an SSH session to BR1 as admin.", "ssh -l admin 192.168.0.226",
          "BR1's address is 192.168.0.226, one number above HQ at 192.168.0.225. The username is admin."),
        line("Password:", "BR1 is asking for the admin SSH password.", "BR1pass",
          "BR1's SSH password is BR1pass. The enable secret, which comes next, is the version with the dash."),
        line("Router2>", "The session landed in user mode. Enter privileged mode.", "enable",
          "Before the hostname is set, this router's prompt says Router2. enable is still required to configure it.",
          ["enable", "en"]),
        line("Password:", "BR1 is asking for its enable secret.", "BR1-pass",
          "BR1's enable secret is BR1-pass. Branch enable secrets keep the dash. SSH passwords leave it out.")
      ]
    },
    {
      id: "br1",
      n: "PART 7",
      title: "Configure BR1",
      blurb: "Name BR1, add the FTP login, the LAN, OSPF, the clock, and save. Sixteen lines.",
      lines: [
        line("Router2#", "Enter global configuration.", "configure terminal",
          "configure terminal opens global configuration on BR1. The prompt still says Router2 until the hostname command.",
          ["configure terminal", "config terminal", "config t", "conf t", "configure t"]),
        line("Router2(config)#", "Name the router BR1.", "hostname BR1",
          "hostname BR1 replaces the Router2 prompt. The following commands show BR1 in the prompt."),
        line("BR1(config)#", "Turn on Cisco Express Forwarding.", "ip cef",
          "ip cef enables Cisco Express Forwarding. It sits near the top of the BR1 block, before the FTP lines."),
        line("BR1(config)#", "Set the FTP username.", "ip ftp username HQadmin",
          "BR1 logs into the backup server as HQadmin, the same username as HQ. The activity scores this 10 points on the running config and 10 again after the save."),
        line("BR1(config)#", "Set the FTP password.", "ip ftp password HQ101",
          "The FTP password is HQ101, shared with HQ. Saved, this pair of FTP lines plus NTP is 30 points of the BR1 score."),
        line("BR1(config)#", "Open BR1's LAN interface.", "interface GigabitEthernet0/0",
          "GigabitEthernet0/0 is BR1's LAN interface.",
          ["interface GigabitEthernet0/0", "interface gi0/0", "interface g0/0", "int gi0/0", "int g0/0"]),
        line("BR1(config-if)#", "Address BR1's LAN.", "ip address 192.168.0.193 255.255.255.224",
          "192.168.0.193 with mask 255.255.255.224 is a /27. The block runs from 192.168.0.192 through 192.168.0.223, and .193 is the gateway."),
        line("BR1(config-if)#", "Bring the LAN interface up.", "no shutdown",
          "no shutdown turns BR1's LAN interface on.",
          ["no shutdown", "no shut"]),
        line("BR1(config-if)#", "Start OSPF process 10.", "router ospf 10",
          "BR1 joins the same OSPF process as HQ, process 10."),
        line("BR1(config-router)#", "Advertise BR1's LAN into area 0.", "network 192.168.0.192 0.0.0.31 area 0",
          "The LAN mask 255.255.255.224 inverts to the wildcard 0.0.0.31, so the network statement is 192.168.0.192 0.0.0.31 area 0."),
        line("BR1(config-router)#", "Leave router configuration.", "exit",
          "exit returns to global configuration for the NTP server and the configuration register."),
        line("BR1(config)#", "Point BR1 at its NTP server.", "ntp server 192.168.0.225",
          "BR1 takes its time from HQ, and HQ's address is 192.168.0.225. HQ itself uses 8.8.8.100. The activity scores this line 10 points now and 10 after you save."),
        line("BR1(config)#", "Set the configuration register.", "config-register 0x2102",
          "0x2102 is the same normal boot setting used on HQ."),
        line("BR1(config)#", "Return to privileged mode.", "end",
          "end reaches the BR1# prompt, where the save is typed."),
        line("BR1#", "Save the running configuration.", "write memory",
          "write memory is worth the most on BR1. The FTP username, FTP password, and NTP server are each scored again on the startup config, 30 points that exist only after this save.",
          ["write memory", "write", "wr", "copy running-config startup-config", "copy run start"]),
        line("BR1#", "Leave the SSH session.", "exit",
          "exit closes the session and returns you to BR2. That is the end of the configuration sequence.")
      ]
    }
  ];

  const api = { PARTS, accepted };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.IT2626L = api;
})(typeof window !== "undefined" ? window : globalThis);
