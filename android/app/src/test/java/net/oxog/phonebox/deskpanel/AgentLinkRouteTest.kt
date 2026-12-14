package net.oxog.phonebox.deskpanel

import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34])
class AgentLinkRouteTest {
    @Test
    fun directWifiStandbyIsReevaluatedAfterSwitchingFromUsb() {
        val modes = mutableListOf<String>()
        lateinit var link: AgentLink
        link = AgentLink(RuntimeEnvironment.getApplication()) {
            modes.add(StandbyPolicy.modeForConnection("off", link.lastConnectedRoute == AgentLink.Route.WIFI))
        }

        link.recordRoute(AgentLink.Route.USB)
        assertEquals(listOf("off"), modes)

        link.recordRoute(AgentLink.Route.NONE)
        assertEquals(AgentLink.Route.USB, link.lastConnectedRoute)
        link.recordRoute(AgentLink.Route.WIFI)
        assertEquals(listOf("off", StandbyPolicy.WIFI_DATA), modes)

        link.recordRoute(AgentLink.Route.NONE)
        assertEquals(AgentLink.Route.WIFI, link.lastConnectedRoute)
        link.recordRoute(AgentLink.Route.WIFI)
        assertEquals(listOf("off", StandbyPolicy.WIFI_DATA), modes)

        link.recordRoute(AgentLink.Route.USB)
        assertEquals(listOf("off", StandbyPolicy.WIFI_DATA, "off"), modes)
    }
}
